"""Run the locked protocol. Do not select models or cutoffs in this module."""
import json
import joblib
import numpy as np
import pandas as pd
from threadpoolctl import threadpool_limits

from features import V2, ROOT, GROUPS, BASE, SEED, REFERENCE, build, sha, write_json
from training import ART, DEV, forecast
from evaluation import counts, selected, probability_metrics

OUT = V2/'results'
PKG = V2/'dashboard_data'
NAMES = ['persistence','V1_A','V1_B','V1_tree_B','refit_B','V2_raw','V2']
FRACTIONS = (.05,.10,.20)


def load_locked():
    lock = json.loads((ART/'lock.json').read_text('utf8'))
    for name,checksum in lock['files'].items():
        if sha(ROOT/name)!=checksum:
            raise RuntimeError('Changed input or model: '+name)
    bundle = joblib.load(ART/'onset.joblib')
    for key in ['winner','calibration','edges','cutoffs']:
        assert bundle[key]==lock[key]
    return lock,bundle


def ranked_mask(data, key, k):
    order = data.sort_values([key,'tie'],ascending=[False,True]).index[:k]
    return pd.Series(data.index.isin(order),index=data.index)


def budget(data, fraction):
    g = data[data.verified].copy()
    k = int(np.floor(len(g)*fraction))
    results = {}
    chosen = {key:ranked_mask(g,key,k) for key in NAMES}
    for key,mask in chosen.items():
        results[key] = counts(g.onset,mask)
        data.loc[g.index,f'pick_{key}_{round(100*fraction)}'] = mask.astype(float)
    a,b = chosen['V1_B'],chosen['V2']
    event = g.onset.eq(1)
    extra = int((event & b & ~a).sum())
    lost = int((event & a & ~b).sum())
    assert (extra-lost) == results['V2']['tp'] - results['V1_B']['tp']
    return dict(budget=fraction,k=k,models=results,extra=extra,lost=lost,
                both=int((a & b & event).sum()),missed=int((~a & ~b & event).sum()),
                delta=100*(extra-lost)/k if k else None)


def all_night(data):
    g = data[data.inputs & data.hot.notna()]
    pool = g[g.risk]
    k = len(g)//10
    old = ranked_mask(g,'V1_B',k)
    onset = ranked_mask(pool,'V2',k).reindex(g.index,fill_value=False)
    hybrid = ((old & ~g.risk) | ranked_mask(pool,'V2',int(old[g.risk].sum()))
              .reindex(g.index,fill_value=False))
    result = {}
    for key,mask in [('V1_B',old),('V2_only',onset),('hybrid',hybrid)]:
        assert int(mask.sum())==k
        data.loc[g.index,'all_pick_'+key] = mask.astype(float)
        result[key] = dict(**counts(g.hot,mask),onsets=int((g.risk & mask & g.hot.eq(1)).sum()),
            continuations=int((~g.risk & mask & g.hot.eq(1)).sum()))
    return result


def daily(data,bundle):
    results = {}
    thresholds = dict(bundle['cutoffs'])
    for key,cutoff in thresholds.items():
        data['signal_'+key] = data[key].gt(cutoff).astype(float).where(data.risk)
        s = data['signal_'+key]
        v = data.verified
        results[key] = dict(cutoff=cutoff,**counts(data.loc[v,'onset'],s[v]),
                            total=int(s.sum()),unverified=int(s[~v].sum()))
    cutoff = REFERENCE['diagnostics']['B']['cutoff']
    old = data.loc[v,'V1_B'].gt(cutoff)
    results['V1_B_original_threshold'] = dict(cutoff=cutoff,**counts(data.loc[v,'onset'],old))
    return results


def calibration(data, edges):
    g = data[data.verified]
    bins = []
    metrics = {}
    for key,cutpoints in edges.items():
        metrics[key] = probability_metrics(g.onset,g[key])
        metrics[key]['mean_prediction'] = g[key].mean()
        limits = [-np.inf,*sorted(set(cutpoints)),np.inf]
        ix = pd.cut(g[key],limits,labels=False)
        for i,group in g.groupby(ix):
            bins.append(dict(model=key,bin=int(i),lower=limits[i] if i>0 else None,
                upper=limits[i+1] if i+1<len(limits)-1 else None,n=len(group),
                predicted=group[key].mean(),observed=group.onset.mean()))
    return metrics,bins


def uncertainty(d, days):
    # Calendar blocks include ineligible and missing dates. Repeated draws keep multiplicity.
    rng = np.random.default_rng(SEED+days)
    cols = ['onset','tie','V1_B','V2','refit_B','V1_tree_B','V1_A','signal_V1_B','signal_V2']
    data = d[cols].to_numpy(dtype=float)
    n = len(data)
    results = {key:[] for key in ['delta_5','delta_10','delta_20','delta_vs_refit',
                 'delta_vs_tree','delta_vs_A','daily_fp_per100','daily_fn_per100','brier_change']}
    for _ in range(2000):
        starts = rng.integers(0,n-days+1,int(np.ceil(n/days)))
        block = data[(starts[:,None]+np.arange(days)).ravel()[:n]]
        good = block[np.isfinite(block[:,0])]
        assert np.isfinite(good).all()
        y = good[:,0].astype(bool)
        if not len(y):
            continue
        for frac in FRACTIONS:
            k = int(np.floor(frac*len(y)))
            if k==0:
                continue
            b = y[selected(good[:,3],good[:,1],frac)].sum()
            a = y[selected(good[:,2],good[:,1],frac)].sum()
            results[f'delta_{int(100*frac)}'].append(100*(b-a)/k)
            if frac==.1:
                for j,key in [(4,'refit'),(5,'tree'),(6,'A')]:
                    x = y[selected(good[:,j],good[:,1],frac)].sum()
                    results['delta_vs_'+key].append(100*(b-x)/k)
        ds = good[:,8]-good[:,7]
        results['daily_fp_per100'].append(100*np.mean(ds*~y))
        results['daily_fn_per100'].append(-100*np.mean(ds*y))
        results['brier_change'].append(np.mean((good[:,3]-y)**2-(good[:,2]-y)**2))
    return dict(block_days=days,seed=SEED+days,valid=len(results['delta_10']),
                valid_by_metric={k:len(v) for k,v in results.items()},
                intervals={k:np.quantile(v,[.025,.975]).tolist() for k,v in results.items()})


def summarize(d, bundle):
    result = dict(calendar=len(d), inputs=int(d.inputs.sum()),at_risk=int(d.risk.sum()),
        target_complete=int(d.target.notna().sum()),verified=int(d.verified.sum()),
        onsets=int(d.onset.sum()), start=str(d.date.min().date()), end=str(d.date.max().date()))
    result['daily'] = daily(d,bundle)
    result['fixed'] = {str(round(100*f)):budget(d,f) for f in FRACTIONS}
    result['all_nights'] = all_night(d)
    result['metrics'],result['calibration'] = calibration(d,bundle['edges'])
    result['uncertainty'] = [uncertainty(d,days) for days in [14,7,28]]
    return result


def predict_full(d, bundle):
    fields = list(dict.fromkeys(BASE + ['risk','inputs','margin','threshold'] +
                  [c for part in bundle['fitted'].values() for c in part['features']]))
    pred = forecast(d[fields],bundle)
    assert pred.V2.notna().equals(d.risk)
    return pd.concat([d,pred],axis=1)


def evaluate():
    lock,bundle = load_locked()
    for directory in [OUT,PKG]:
        directory.mkdir(exist_ok=True)
    data, slots = build(final=True)
    assert data.date.is_monotonic_increasing and len(data)==334
    d = predict_full(data,bundle)
    evaluation = summarize(d,bundle)
    evaluation['protocol_lock_sha256'] = sha(ART/'lock.json')
    evaluation['winner'] = lock['winner']
    evaluation['evidence'] = 'limited' if min(evaluation['onsets'],evaluation['fixed']['10']['k'])<50 else 'exploratory'
    info = d.groupby('month').agg(calendar=('date','size'),inputs=('inputs','sum'),
        at_risk=('risk','sum'),verified=('verified','sum'),events=('onset','sum'),
        signals_V1_B=('signal_V1_B','sum'),signals_V2=('signal_V2','sum'))
    info.to_csv(PKG/'coverage.csv')
    d.to_parquet(OUT/'predictions.parquet',index=False)
    d[GROUPS['regional']].loc[d.risk].notna().mean().rename('availability').to_csv(OUT/'availability.csv')
    slots[['night','slot','time','t','td','heat','t_type']].to_csv(PKG/'hourly.csv',index=False)
    fields = ['date','night_id','time_16','previous','prev_threshold','afternoon_t','afternoon_td',
              'target','threshold','n_hours','hot','inputs','risk','verified','onset',
              'V1_A','V1_B','V1_tree_B','refit_B','V2_raw','V2','persistence','tie']
    fields += [k for k in d if k.startswith(('pick_', 'signal_', 'all_pick_'))]
    d[fields].to_csv(PKG/'nights.csv',index=False)
    write_json(PKG/'summary.json',evaluation)
    print('N, risk, verified, events:', *(evaluation[k] for k in ['calendar','at_risk','verified','onsets']))
    print('10%',evaluation['fixed']['10'])
    print('CI',evaluation['uncertainty'][0])
    print('Daily', {k:(v['tp'],v['fp']) for k,v in evaluation['daily'].items()})
    print('Scores',{k:(round(v['average_precision'],4),round(v['brier'],4)) for k,v in evaluation['metrics'].items()})
    print('All nights',evaluation['all_nights'])


if __name__=='__main__':
    with threadpool_limits(limits=2):
        evaluate()
