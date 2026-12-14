"""Run frozen exploratory experiments and export predictions and diagnostics."""
from pathlib import Path
import json, hashlib
import numpy as np
import pandas as pd
import joblib
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from sklearn.linear_model import LogisticRegression
from sklearn.ensemble import HistGradientBoostingClassifier
from evaluation import tie_key,paired_summary,counts,probability_metrics,bootstrap,matched_pairs
from protocol_settings import CFG

ROOT=Path(__file__).resolve().parents[1]

def dump(path,value):
    def convert(obj):
        if isinstance(obj,dict): return {str(k):convert(v) for k,v in obj.items()}
        if isinstance(obj,(list,tuple)): return [convert(v) for v in obj]
        if isinstance(obj,(np.integer,np.bool_)): return obj.item()
        if isinstance(obj,(float,np.floating)): return float(obj) if np.isfinite(obj) else None
        if isinstance(obj,(pd.Timestamp,Path)): return str(obj)
        return obj
    path.write_text(json.dumps(convert(value),ensure_ascii=False,indent=2,allow_nan=False),encoding='utf8')

def fit_experiment(base, name, target='target_strict', quantile=0.9, mode='strict', hour=16, family='logistic', rh_feature=False, common_hours=False, train_end=2022, validation_year=2023, test_years=(2024,2025)):
    d=base.copy()
    train=d.year.between(2019,train_end)
    threshold=d.loc[train].groupby('month')[target].quantile(quantile)
    d['threshold']=d.month.map(threshold)
    d['y']=(d[target]>d.threshold).astype(float).where(d[target].notna())
    d['previous']=d[f'previous_{mode}']
    d['afternoon_t']=d[f't_{hour}']
    d['afternoon_td']=d[f'td_{hour}']
    d['sin_month']=np.sin(2*np.pi*d.month/12)
    d['cos_month']=np.cos(2*np.pi*d.month/12)
    d['afternoon_rh']=100*np.exp(17.67*d.afternoon_td/(d.afternoon_td+243.5)-17.67*d.afternoon_t/(d.afternoon_t+243.5))
    features=['sin_month','cos_month','previous','afternoon_t']
    extra='afternoon_rh' if rh_feature else 'afternoon_td'
    shared=d[features+[extra]].notna().all(axis=1)
    if common_hours:
        shared &= d[[f'{v}_{h}' for v in ['t','td'] for h in [12,14,16]]].notna().all(axis=1)
    fitmask=train & shared & d.y.notna()
    valmask=d.year.eq(validation_year) & shared
    if d.loc[fitmask,'y'].nunique()<2: raise ValueError(f'one-class training: {name}')
    diagnostics={}
    coefficients=[]
    for label,cols in [('A',features),('B',features+[extra])]:
        if family=='logistic':
            model=make_pipeline(StandardScaler(),LogisticRegression(C=1,max_iter=1000,random_state=CFG['seed']))
        else:
            model=HistGradientBoostingClassifier(learning_rate=.05,max_iter=100,max_leaf_nodes=7,l2_regularization=1,early_stopping=False,random_state=CFG['seed'])
        model.fit(d.loc[fitmask,cols],d.loc[fitmask,'y'])
        d[f'score_{label}']=np.nan
        d.loc[shared,f'score_{label}']=model.predict_proba(d.loc[shared,cols])[:,1]
        cutoff=float(d.loc[valmask,f'score_{label}'].quantile(.9))
        d[f'signal_{label}']=np.where(shared,(d[f'score_{label}']>cutoff).astype(float),np.nan)
        vv=valmask & d.y.notna()
        valid_metrics=probability_metrics(d.loc[vv,'y'],d.loc[vv,f'score_{label}'])
        diagnostics[label]={'features':cols,'cutoff':cutoff,'validation':valid_metrics}
        joblib.dump(model,ROOT/f'models/{name}_{label}.joblib')
        if family=='logistic':
            coefficients += [dict(model=label,feature=f,coefficient=c,odds_ratio_per_training_sd=np.exp(c)) for f,c in zip(cols,model[-1].coef_[0])]
        if label=='A':
            only_t=features.copy()
            extended=d.copy()
            extended['afternoon_t']=d.afternoon_t.fillna(d[f't_only_{hour}'])
            own=extended[only_t].notna().all(axis=1)
            d['score_A_available']=np.nan
            d.loc[own,'score_A_available']=model.predict_proba(extended.loc[own,only_t])[:,1]
    test=d[d.year.isin(test_years)].copy()
    ranked,choices=paired_summary(test,.1)
    results={'name':name,'target':target,'quantile':quantile,'hour':hour,'family':family,
             'n_train':int(fitmask.sum()),'n_validation_input':int(valmask.sum()),'thresholds':threshold.to_dict(),
             'diagnostics':diagnostics,'fixed_budget':ranked,'coefficients':coefficients}
    complete=test.dropna(subset=['y','score_A','score_B'])
    results['daily']={label:counts(complete.y,complete[f'signal_{label}']) for label in ['A','B']}
    results['daily_coverage']={label:{'input_n':int(test[f'score_{label}'].notna().sum()),
               'signals_all':int(test[f'signal_{label}'].sum()),
               'unverified_signals':int(test.loc[test.y.isna(),f'signal_{label}'].sum())} for label in ['A','B']}
    results['daily_coverage']['A']['input_n_without_td_requirement']=int(test.score_A_available.notna().sum())
    results['probability']={label:probability_metrics(complete.y,complete[f'score_{label}']) for label in ['A','B']}
    results['yearly']=[dict(year=int(year),**paired_summary(group,.1)[0]) for year,group in test.groupby('year')]
    results['calibration']={'metadata':{'boundary_source':'shared complete-input validation dates only',
        'closure':'(lower_bound, upper_bound]', 'null_lower_bound':'negative infinity',
        'null_upper_bound':'positive infinity','requested_bins':5}}
    for label in ['A','B']:
        edges=np.unique(d.loc[valmask,f'score_{label}'].quantile(np.linspace(0,1,6)).to_numpy())
        edges[0],edges[-1]=-np.inf,np.inf
        groups=pd.cut(complete[f'score_{label}'],edges,labels=False)
        table=complete.assign(bin=groups).groupby('bin').agg(n=('y','size'),predicted=(f'score_{label}','mean'),observed=('y','mean')).reset_index()
        table['lower_bound']=[edges[int(i)] for i in table.bin]
        table['upper_bound']=[edges[int(i)+1] for i in table.bin]
        results['calibration'][label]=table.to_dict('records')
    test.to_parquet(ROOT/f'data/interim/predictions_{name}.parquet',index=False)
    return results,test,d

def run():
    base=pd.read_parquet(ROOT/f'data/processed/nightly_{CFG["station"]}.parquet')
    base=base[base.year.between(2019,2025)].copy().reset_index(drop=True)
    base['tie']=base.night_id.map(tie_key)
    base['dawn_target']=base.dawn_thi.where(base.n_dawn.eq(3))
    base['temperature_target']=base.night_temperature.where(base.strict)
    all_results=[]
    specifications=[('primary',{}),('p95',{'quantile':.95}),('dawn',{'target':'dawn_target'}),
       ('temperature',{'target':'temperature_target'}),('six_hours',{'mode':'relaxed','target':'target_relaxed'}),
       ('relative_humidity',{'rh_feature':True}),('tree',{'family':'tree'})]
    for name,kwargs in specifications:
        result,test,full=fit_experiment(base,name,**kwargs)
        result['bootstrap']=bootstrap(test)
        if name=='primary':
            primary_test,primary_full=test,full
            result['budget_sensitivity']=[dict(**paired_summary(test,b)[0],bootstrap=bootstrap(test,fraction=b)) for b in [.05,.2]]
            result['block_sensitivity']=[bootstrap(test,block=b) for b in [7,28]]
            result['leave_one_year_out']=result['yearly']
            dump(ROOT/'dashboard_data/pairs.json',matched_pairs(test))
            for year,g in test.groupby('year'):
                for budget in CFG['budgets']:
                    _,chosen=paired_summary(g,budget)
                    for label in ['A','B']:
                        test.loc[chosen.index,f'chosen_{label}_{int(budget*100)}']=chosen[f'chosen_{label}'].astype(float)
            test.to_csv(ROOT/'dashboard_data/nights.csv',index=False)
        all_results.append(result)
        dump(ROOT/f'reports/tables/{name}.json',result)
        print(name,result['fixed_budget']['net'],result['fixed_budget']['delta'],result['bootstrap']['delta_ci95'],flush=True)
    lead=[]
    for hour in [12,14,16]:
        result,_,_=fit_experiment(base,f'hour_{hour}',hour=hour,common_hours=True)
        lead.append(result)
    dump(ROOT/'reports/tables/lead_time.json',lead)
    dump(ROOT/'reports/tables/expanding_validation.json',{'status':'not_available','reason':'Four training years are needed for 100 complete nights per calendar month. No earlier expanding-window split satisfies the reference requirement. Use the held-out 2023 validation year.'})
    fit=primary_full[primary_full.year.le(2022) & primary_full.y.notna()]
    monthly=fit.groupby('month').y.mean()
    complete=primary_test.dropna(subset=['y','score_A','score_B']).copy()
    clim=complete.month.map(monthly)
    previous_month=(complete.date-pd.Timedelta(days=1)).dt.month
    thresholds=fit.groupby('month').threshold.first()
    persistence=complete.previous_strict-previous_month.map(thresholds)
    baselines={'climatology':probability_metrics(complete.y,clim),'persistence':'raw previous THI minus previous-month P90; ranking only'}
    for key,values in [('climatology',clim),('persistence',persistence)]:
        copy=complete.copy()
        copy['score_A']=values
        copy['score_B']=values
        baselines[f'{key}_selection']=paired_summary(copy,.1)[0]['A']
    dump(ROOT/'reports/tables/baselines.json',baselines)
    dump(ROOT/'dashboard_data/checks.json',{'experiments':all_results,'lead_time':lead,'baselines':baselines})
    dump(ROOT/'dashboard_data/summary.json',all_results[0])
    dump(ROOT/'dashboard_data/model_metrics.json',all_results[0]['probability'])
    dump(ROOT/'dashboard_data/calibration.json',all_results[0]['calibration'])
    dump(ROOT/'dashboard_data/yearly_performance.json',all_results[0]['yearly'])
    dump(ROOT/'dashboard_data/feature_importance.json',{'method':'regularized_logistic_coefficients','values':all_results[0]['coefficients']})
    dump(ROOT/'config/analysis_run.json',{'protocol_sha256':hashlib.sha256((ROOT/'config/protocol.json').read_bytes()).hexdigest(),'seed':CFG['seed'],'status':'computed','created_utc':pd.Timestamp.now(tz='UTC')})

if __name__=='__main__': run()
