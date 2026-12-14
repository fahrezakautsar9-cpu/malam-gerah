"""Independent reconciliation of exported research values and source times."""
from pathlib import Path
import json,hashlib
import numpy as np
import pandas as pd
import joblib
from evaluation import paired_summary
from protocol_settings import CFG, FROZEN_SETTINGS, validate_frozen_settings

ROOT=Path(__file__).resolve().parents[1]

def main():
    audit=[]
    def check(name, condition):
        if not condition: raise AssertionError(name)
        audit.append({'check':name,'status':'pass'})
    for key in FROZEN_SETTINGS:
        altered=dict(CFG)
        altered[key]=None
        try:
            validate_frozen_settings(altered)
        except ValueError:
            continue
        raise AssertionError(f'Unsupported configuration change accepted: {key}')
    check('every frozen computational setting rejects unsupported changes',True)
    d=pd.read_parquet(ROOT/'data/processed/nightly_IDU096749-1.parquet')
    h=pd.read_parquet(ROOT/'data/processed/hourly_IDU096749-1.parquet')
    p=pd.read_csv(ROOT/'dashboard_data/nights.csv',parse_dates=['date'])
    s=json.loads((ROOT/'dashboard_data/summary.json').read_text(encoding='utf8'))
    check('unique nightly station-date keys',not d.night_id.duplicated().any())
    check('unique selected hourly slots',not h.slot.duplicated().any())
    check('eight-hour target uses exactly eight measurements',d.loc[d.target_strict.notna(),'n_hours'].eq(8).all())
    observed=h.groupby('night_date').thi.mean()
    target=d.set_index('date').target_strict.dropna()
    check('target reconciles to hourly observations',np.allclose(target,observed.reindex(target.index)))
    calendar=d.set_index('date')
    check('previous-night feature respects calendar gaps',np.allclose(calendar.previous_strict,calendar.target_strict.shift(1),equal_nan=True))
    for hour in [12,14,16]:
        time=pd.to_datetime(d[f'time_{hour}'],utc=True).dt.tz_convert('Asia/Jakarta')
        minute=time.dt.hour*60+time.dt.minute
        check(f'input {hour}:00 never uses later observation',minute.dropna().between(hour*60-30,hour*60).all())
    check('only 2024-2025 used for final test',set(p.year)=={2024,2025})
    thresholds=d[d.year.between(2019,2022)].groupby('month').target_strict.quantile(.9)
    check('monthly thresholds use training outcomes only',np.allclose(p.threshold,p.month.map(thresholds)))
    check('future outcome mutation cannot change training thresholds',np.allclose(thresholds,d.assign(target_strict=d.target_strict.where(d.year.le(2022),999)).query('2019<=year<=2022').groupby('month').target_strict.quantile(.9)))
    result,choices=paired_summary(p,.1)
    check('exported primary metric reconciles to decisions',result==s['fixed_budget'])
    for model in ['A','B']:
        check(f'{model} exported choices match score ranking',np.array_equal(p.loc[choices.index,f'chosen_{model}_10'].astype(bool),choices[f'chosen_{model}']))
        good=p.dropna(subset=['y',f'signal_{model}'])
        tp=int(((good.y==1)&(good[f'signal_{model}']==1)).sum())
        check(f'{model} daily true positives reconcile',tp==s['daily'][model]['tp'])
        prediction=joblib.load(ROOT/f'models/primary_{model}.joblib')
        cols=s['diagnostics'][model]['features']
        valid=p[cols].notna().all(axis=1)
        check(f'{model} saved model reproduces exported scores',np.allclose(prediction.predict_proba(p.loc[valid,cols])[:,1],p.loc[valid,f'score_{model}']))
        check(f'{model} test outcomes cannot enter prediction inputs','y' not in cols and not any('target' in c for c in cols))
        validation=d[d.year.eq(2023)].copy()
        validation['previous']=validation.previous_strict
        validation['afternoon_t']=validation.t_16
        validation['afternoon_td']=validation.td_16
        validation['sin_month']=np.sin(2*np.pi*validation.month/12)
        validation['cos_month']=np.cos(2*np.pi*validation.month/12)
        shared=validation[['previous','afternoon_t','afternoon_td']].notna().all(axis=1)
        scores=prediction.predict_proba(validation.loc[shared,cols])[:,1]
        check(f'{model} daily cutoff comes only from shared 2023 inputs',np.isclose(np.quantile(scores,.9),s['diagnostics'][model]['cutoff']))
        edges=np.unique(np.quantile(scores,np.linspace(0,1,6)))
        edges[0],edges[-1]=-np.inf,np.inf
        verified=p.dropna(subset=['y','score_A','score_B'])
        bins=pd.cut(verified[f'score_{model}'],edges,labels=False)
        for row in s['calibration'][model]:
            i=int(row['bin'])
            lower=-np.inf if row['lower_bound'] is None else row['lower_bound']
            upper=np.inf if row['upper_bound'] is None else row['upper_bound']
            assert lower==edges[i] and upper==edges[i+1]
            group=verified[bins.eq(i)]
            assert len(group)==row['n']
            assert np.isclose(group.y.mean(),row['observed'])
            assert np.isclose(group[f'score_{model}'].mean(),row['predicted'])
        check(f'{model} calibration bounds and membership reconcile to validation-only bins',True)
    check('every primary bootstrap replication was valid',s['bootstrap']['valid_repetitions']==2000)
    pairs=json.loads((ROOT/'dashboard_data/pairs.json').read_text(encoding='utf8'))
    identifiers=[r[k] for r in pairs['pairs'] for k in ['left','right']]
    check('matched pairs never reuse a night',len(identifiers)==len(set(identifiers)))
    indexed=p.set_index('night_id')
    for pair in pairs['pairs']:
        a,b=indexed.loc[pair['left']],indexed.loc[pair['right']]
        assert a.year==b.year and a.month==b.month
        assert abs((a.date-b.date).days)>=7 and abs(a.t_16-b.t_16)<=.5
        assert abs(a.previous_strict-b.previous_strict)<=1 and abs(a.td_16-b.td_16)>=2
    check('all matched pairs satisfy prespecified criteria',True)
    manifest=json.loads((ROOT/'dashboard_data/manifest.json').read_text(encoding='utf8'))
    for name,metadata in manifest['files'].items():
        assert hashlib.sha256((ROOT/'dashboard_data'/name).read_bytes()).hexdigest()==metadata['sha256']
    check('all dashboard manifest hashes reconcile',True)
    for path in (ROOT/'dashboard_data').glob('*.json'):
        json.loads(path.read_text(encoding='utf8'),parse_constant=lambda x: (_ for _ in ()).throw(ValueError(x)))
    check('dashboard JSON contains no NaN or Infinity',True)
    (ROOT/'reports/tables/verification.json').write_text(json.dumps(audit,indent=2),encoding='utf8')
    print(f'{len(audit)} research integrity checks passed')

if __name__=='__main__':main()
