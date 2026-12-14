"""Expanding-window candidate screening and immutable final-estimator snapshot."""
import platform
from importlib.metadata import version

import joblib
import numpy as np
import pandas as pd
from scipy.special import expit, logit, ndtr
from sklearn.ensemble import HistGradientBoostingClassifier, ExtraTreesClassifier
from sklearn.impute import SimpleImputer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from threadpoolctl import threadpool_limits

from features import BASE, GROUPS, ROOT, V2, SEED, build, sha, snapshot, write_json
from evaluation import counts, selected, probability_metrics

ART = V2/'artifacts'
DEV = V2/'development'
OLD = {'V1_A':'primary_A', 'V1_B':'primary_B','V1_tree_B':'tree_B'}
COMPACT = BASE + ['heat_16','margin','threshold','mean_margin_7','max_t','wind',
                  'north','east','pressure_6h','cloud_mean','rain_report','halim_heat']
GROUPS = dict(GROUPS, compact=COMPACT)
SPECS = {'refit_B': ('base','logit',1)}
for group in ['thermal','weather','regional','compact']:
    for method,penalty in [('logit',10),('logit',50),('ridge',75),
                           ('boost',0),('forest',0)]:
        SPECS[f'{group}_{method}{penalty or ""}'] = (group,method,penalty)
BLENDS = {g+'_blend': [g+'_'+s for s in ('logit10','ridge75','forest','boost')]
          for g in ['thermal','weather','regional','compact']}
BLENDS['multi_blend'] = ['weather_logit50','regional_logit50','regional_ridge75',
                         'compact_forest','compact_logit10','weather_boost']
BLENDS['local_blend'] = ['thermal_ridge75','weather_logit10','weather_forest','weather_boost']


def train_one(d, spec):
    group,method,penalty = spec
    fields = GROUPS[group]
    transforms = [SimpleImputer(strategy='median')]
    if method in ['logit','ridge']:
        transforms.append(StandardScaler())
    if method == 'logit':
        model = LogisticRegression(alpha=penalty, max_iter=1500,random_state=SEED)
    elif method == 'ridge':
        model = Ridge(alpha=penalty)
    elif method == 'boost':
        model = HistGradientBoostingClassifier(max_iter=75, learning_rate=.045,
            max_leaf_nodes=5, min_samples_leaf=30, l2_regularization=3,
            early_stopping=False, random_state=SEED)
    elif method == 'forest':
        model = ExtraTreesClassifier(n_estimators=240,max_features=.65,
            min_samples_leaf=12,n_jobs=2,random_state=SEED)
    else:
        raise ValueError(method)
    estimator = make_pipeline(*transforms,model)
    assert d.verified.all() and d.margin.le(0).all()
    estimator.fit(d[fields],d.target if method=='ridge' else d.onset)
    sigma = float(np.std(d.target-estimator.predict(d[fields]))) if method=='ridge' else None
    return dict(features=fields,method=method,estimator=estimator,sigma=sigma)


def candidate_scores(fitted, d):
    p = pd.DataFrame(index=d.index)
    for name,bundle in fitted.items():
        model = bundle['estimator']
        x = d[bundle['features']]
        if bundle['method']=='ridge':
            p[name] = ndtr((model.predict(x)-d.threshold)/bundle['sigma'])
        else:
            p[name] = model.predict_proba(x)[:,1]
    for name, parts in BLENDS.items():
        if all(k in p for k in parts):
            p[name] = p[parts].mean(axis=1)
    assert np.isfinite(p).all().all()
    return p


def baselines(d):
    scores = pd.DataFrame(index=d.index)
    for name,path in OLD.items():
        model = joblib.load(ROOT/'models'/f'{path}.joblib')
        fields = BASE[:-1] if name=='V1_A' else BASE
        ok = d.inputs
        scores.loc[ok,name] = model.predict_proba(d.loc[ok,fields])[:,1]
    scores['persistence'] = d.margin.where(d.inputs)
    return scores


def make_folds(d):
    # Every year is scored once using only data available before that year.
    oof = []
    for year in [2023,2024,2025]:
        fit = d[d.year.lt(year) & d.verified]
        val = d[d.year.eq(year)].copy()
        scoring = val[val.risk]
        print('train through',year-1,len(fit),'validation',year,len(scoring),flush=True)
        trained = {k:train_one(fit, spec) for k,spec in SPECS.items()}
        pred = candidate_scores(trained,scoring)
        oof.append(pd.concat([val,baselines(val),pred],axis=1))
    return pd.concat(oof).sort_index()


def screen(oof):
    rows = []
    for year,year_data in oof.groupby('year'):
        valid = year_data[year_data.verified]
        y = valid.onset
        for col in [*OLD,'persistence',*SPECS,*BLENDS]:
            x = valid[col]
            assert x.notna().all()
            metrics = probability_metrics(y, x if col!='persistence' else expit(x))
            if col=='persistence':
                metrics['brier'] = None
            picks = {b: counts(y,selected(x,valid.tie,b/100)) for b in (5,10,20)}
            objective = (.5*picks[10]['precision']+.3*metrics['average_precision']
                         +.2*picks[20]['precision'])
            rows.append(dict(year=year,model=col,**metrics,events=int(y.sum()),
                             k=picks[10]['selections'],tp=picks[10]['tp'],
                             precision_10=picks[10]['precision'],precision_20=picks[20]['precision'],
                             objective=objective))
    yearly = pd.DataFrame(rows)
    yearly.to_csv(DEV/'folds.csv',index=False)
    board = yearly.groupby('model').agg(objective=('objective','mean'),
        average_precision=('average_precision','mean'), precision_10=('precision_10','mean'),
        precision_20=('precision_20','mean'), brier=('brier','mean'),
        tp=('tp','sum'),k=('k','sum'),events=('events','sum')).reset_index()
    board['candidate'] = ~board.model.isin([*OLD,'persistence'])
    board = board.sort_values(['objective','average_precision','model'],ascending=[False,False,True])
    board.to_csv(DEV/'leaderboard.csv',index=False)
    print(board.head(8).round(4).to_string(index=False))
    return board[board.candidate].iloc[0].model


def logits(score):
    return logit(np.clip(np.asarray(score),1e-6,1-1e-6)).reshape(-1,1)


def recalibrate(score,cal):
    return expit(cal['intercept']+cal['slope']*logits(score).ravel())


def forecast(d, bundle):
    # Input schema excludes all target-night values and target availability.
    use = d[d.risk]
    raw = candidate_scores(bundle['fitted'],use)
    top = raw[bundle['winner']]
    p = baselines(d)
    p.loc[use.index,'refit_B'] = raw.refit_B
    p.loc[use.index,'V2_raw'] = top
    p.loc[use.index,'V2'] = recalibrate(top,bundle['calibration'])
    return p


def develop():
    if (ART/'lock.json').exists():
        raise FileExistsError('Existing lock. Reproduce in a separate copy of the project.')
    for path in (ART, DEV):
        path.mkdir(parents=True,exist_ok=True)
    files = snapshot()
    d,_ = build()
    d.to_parquet(DEV/'features.parquet',index=False)
    d[d.risk].groupby('year')[GROUPS['regional']].agg(lambda col: col.notna().mean()).to_csv(DEV/'availability.csv')
    oof = make_folds(d)
    frozen = pd.read_csv(ROOT/'dashboard_data/nights.csv').set_index('night_id')
    align = oof[oof.year.ge(2024)].set_index('night_id').loc[frozen.index]
    for model in ('A','B'):
        np.testing.assert_allclose(align['V1_'+model],frozen['score_'+model],equal_nan=True)
    winner = screen(oof)
    valid = oof[oof.verified]
    calibration = LogisticRegression(alpha=1,random_state=SEED)
    calibration.fit(logits(valid[winner]),valid.onset)
    cal = {'slope':float(calibration.coef_[0,0]),'intercept':float(calibration.intercept_[0])}
    assert cal['slope'] > 0
    oof['V2_raw'] = oof[winner]
    oof['V2'] = recalibrate(oof[winner],cal)
    input_days = oof[oof.risk]
    scored = [*OLD,'refit_B','V2','V2_raw']
    cutoffs = input_days[scored].quantile(.90).to_dict()
    edges = {key:input_days[key].quantile([.2,.4,.6,.8]).tolist() for key in scored}
    oof.to_parquet(DEV/'forward_predictions.parquet',index=False)
    fit = d[d.verified]
    components = sorted(set(BLENDS.get(winner,[winner])) | {'refit_B'})
    models = {key:train_one(fit,SPECS[key]) for key in components}
    bundle = dict(fitted=models,winner=winner,calibration=cal,cutoffs=cutoffs,edges=edges)
    joblib.dump(bundle, ART/'onset.joblib',compress=3)
    files.update({p.relative_to(ROOT).as_posix():sha(p) for p in
                  [ART/'onset.joblib',DEV/'leaderboard.csv',DEV/'forward_predictions.parquet',DEV/'folds.csv']})
    write_json(ART/'lock.json',dict(version='2.0',station='IDU096749-1',
        winner=winner,components=components,calibration=cal,edges=edges,cutoffs=cutoffs,
        training_dates=len(fit),training_onsets=int(fit.onset.sum()),
        development='2019-01-01/2025-12-31',evaluation='2026-01-01/2026-11-30',
        folds=[2023,2024,2025],specs=SPECS,blends=BLENDS,features=GROUPS,seed=SEED,
        python=platform.python_version(),versions={p:version(p) for p in
        ['numpy','pandas','scikit-learn','scipy','pyarrow','joblib','threadpoolctl','matplotlib']},
        locked_utc=pd.Timestamp.now(tz='UTC'),files=files))
    print('Selected:',winner,cal,flush=True)


if __name__=='__main__':
    with threadpool_limits(limits=2):
        develop()
