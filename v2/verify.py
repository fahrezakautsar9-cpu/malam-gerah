"""Reconcile targets, forecasts, forward splits and comparative decisions."""
import json
import numpy as np
import pandas as pd

from features import ROOT, P90, sha, write_json
from evaluate import PKG, DEV, OUT, load_locked
from predict import replay


def verify():
    audit = []
    def record(name,ok):
        if not ok:
            raise AssertionError(name)
        audit.append(name)

    lock,bundle = load_locked()
    record('Frozen inputs and model verified by SHA-256',bool(lock['files']))
    for version,folder in [('V1',ROOT/'dashboard_data'),('V2',PKG)]:
        files=json.loads((folder/'manifest.json').read_text('utf8'))['files']
        record(version+' package checksums',all(sha(folder/f)==meta['sha256'] for f,meta in files.items()))
    history = pd.read_parquet(DEV/'features.parquet')
    oof = pd.read_parquet(DEV/'forward_predictions.parquet')
    record('No holdout in fitting or calibration data',history.year.max()==2025 and
           set(oof.year)=={2023,2024,2025} and oof.date.is_unique)
    d = history[history.verified]
    selected = bundle['fitted'][lock['winner']]
    model = selected['estimator']
    record('Imputation solely on 2019-2025 eligible training subset',
           np.allclose(d[selected['features']].median(),model[0].statistics_))
    record('Forecast inputs exclude target availability and outcomes',
           not set(selected['features']) & {'target','hot','onset','verified','n_hours'})
    record('Full training size',len(d)==lock['training_dates'] and d.onset.sum()==lock['training_onsets'])
    for key,threshold in bundle['cutoffs'].items():
        assert np.isclose(oof.loc[oof.risk,key].quantile(.9), threshold)
    record('All signal thresholds originate in prior forward predictions',True)
    for policy,folder,dates in [('strict',PKG,['2026-02-21','2026-10-01']),
                                ('sensitivity_413',PKG/'sensitivity_413',['2026-05-15','2026-10-01'])]:
        s=json.loads((folder/'summary.json').read_text('utf8'))
        r=pd.read_csv(folder/'nights.csv',parse_dates=['date']).set_index('date')
        h=pd.read_csv(folder/'hourly.csv',parse_dates=['night','slot','time'])
        record(policy+' full calendar',r.index.equals(pd.date_range('2026-01-01','2026-11-30')))
        record(policy+' valid hourly observations',h.slot.is_unique and
               h.slot.dt.hour.isin([22,23,0,1,2,3,4,5]).all() and
               (h.time-h.slot).abs().le(pd.Timedelta(minutes=15)).all() and
               (h.slot.dt.tz_localize(None)-pd.Timedelta(hours=22)).dt.normalize().equals(h.night))
        rh=100*np.exp(17.67*h.td/(243.5+h.td)-17.67*h.t/(243.5+h.t))
        thi=h.t*(.8+rh/500)
        agg=thi.groupby(h.night).agg(['mean','size'])
        target=agg['mean'].where(agg['size'].eq(8)).reindex(r.index)
        record(policy+' THI reconstructed from T and dew point',np.allclose(r.target,target,equal_nan=True))
        lag=target.shift(1)
        lag.iloc[0]=history.iloc[-1].target
        record(policy+' exact D-1 with calendar gaps',np.allclose(lag,r.previous,equal_nan=True))
        ref=pd.Series(r.index.month,index=r.index).map(P90)
        prev=pd.Series((r.index-pd.Timedelta(days=1)).month,index=r.index).map(P90)
        risk=(lag<=prev)&r.afternoon_t.notna()&r.afternoon_td.notna()
        verified=risk & target.notna()
        y=target.gt(ref).astype(float).where(verified)
        record(policy+' month boundary, risk and first night',risk.equals(r.risk)
               and verified.equals(r.verified) and np.allclose(y,r.onset,equal_nan=True))
        record(policy+' no score outside at-risk group',r.V2.notna().equals(risk))
        for frac,section in s['fixed'].items():
            k=int(len(r[verified])*int(frac)/100)
            for key,stats in section['models'].items():
                ids=r[verified].sort_values([key,'tie'],ascending=[False,True]).index[:k]
                pick=r[f'pick_{key}_{frac}']
                assert pick.notna().equals(verified)
                assert set(ids)==set(r.index[pick.eq(1)])
                assert stats['tp']==int(y.loc[ids].sum()) and stats['selections']==k
                assert stats['tp']+stats['fn']==int(y.sum())
            assert section['extra']-section['lost']==section['models']['V2']['tp']-section['models']['V1_B']['tp']
        record(policy+' all paired decisions and event counts at 5/10/20%',True)
        for key,threshold in bundle['cutoffs'].items():
            mask=r[key].gt(threshold)&risk
            metrics=s['daily'][key]
            assert metrics['tp']==(mask & y.eq(1)).sum() and metrics['fp']==(mask & y.eq(0)).sum()
            assert metrics['unverified']==(mask & ~verified).sum()
            assert np.isclose(((r.loc[verified,key]-y[verified])**2).mean(),s['metrics'][key]['brier'])
        record(policy+' daily rates and Brier scores',True)
        for date in dates:
            res=replay(date,policy)
            if r.loc[date,'risk']:
                for key in ['V1_B','V2']:
                    assert np.isclose(res['models'][key]['score'],r.loc[date,key])
                    assert res['models'][key]['signal']==bool(r.loc[date,'signal_'+key])
            else:
                assert res['status']!='scored'
            record(policy+' decision reproduced without observations after 16:00 on '+date,True)
    write_json(OUT/'verification.json',dict(passed=len(audit),checks=audit))
    print(len(audit),'checks passed')


if __name__=='__main__':
    verify()
