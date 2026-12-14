"""Supplementary diagnostics. No training, cutoff changes or new deployment decisions."""
import numpy as np
import pandas as pd

from evaluate import DEV, OUT, PKG, load_locked, budget, all_night, counts, probability_metrics
from features import write_json


def nested_check():
    # Reconstruct selection using only years prior to the one being evaluated.
    folds = pd.read_csv(DEV/'folds.csv')
    candidates = pd.read_csv(DEV/'leaderboard.csv').query('candidate').model
    oof = pd.read_parquet(DEV/'forward_predictions.parquet')
    rows = []
    for year in (2024,2025):
        past = folds[folds.model.isin(candidates) & folds.year.lt(year)]
        scores = past.groupby('model',as_index=False)[['objective','average_precision']].mean()
        key = scores.sort_values(['objective','average_precision','model'],
                                 ascending=[False,False,True]).iloc[0].model
        g = oof[oof.year.eq(year)].copy()
        g['V2'] = g[key]
        result = budget(g,.10)
        rows.append(dict(year=year,selected=key,n=result['models']['V2']['n'],k=result['k'],
            events=result['models']['V2']['events'],prior_selection_tp=result['models']['V2']['tp'],
            V1_B_tp=result['models']['V1_B']['tp'],refit_B_tp=result['models']['refit_B']['tp'],
            extra=result['extra'],lost=result['lost']))
    pd.DataFrame(rows).to_csv(OUT/'prior_selection.csv',index=False)
    print('Historical selection',rows)


def periods():
    ext = pd.read_parquet(OUT/'sensitivity_413.parquet')
    g = ext[ext.month.ge(4)].copy()
    result = budget(g,.1)
    view = g[g.verified]
    comparison = {k:dict(metrics=probability_metrics(view.onset,view[k]),
                    daily=counts(view.onset,view['signal_'+k])) for k in ('V1_B','refit_B','V2')}
    write_json(OUT/'april_november.json',dict(budget=result,comparison=comparison,
               note='Post-hoc full-month period after source change. No refitting.'))
    print('April-November',len(view),int(view.onset.sum()),result['k'])
    for k,a in comparison.items():
        print(k,'TP',result['models'][k]['tp'],'AP',a['metrics']['average_precision'],
              'Brier',a['metrics']['brier'],'daily',a['daily']['tp'],a['daily']['fp'])
    cols = ['date','target','threshold','previous','prev_threshold','onset','V1_B','V2',
            'signal_V1_B','signal_V2','pick_V1_B_10','pick_V2_10']
    ext.loc[ext.verified & ext.pick_V1_B_10.ne(ext.pick_V2_10),cols].to_csv(
        OUT/'changed_choices_413.csv',index=False)
    events = ext[ext.onset.eq(1)]
    print('Only V2 daily',int((events.signal_V2>events.signal_V1_B).sum()),
          'Only V1 daily',int((events.signal_V1_B>events.signal_V2).sum()))


def describe():
    lock,bundle = load_locked()
    model = bundle['fitted'][lock['winner']]
    est = model['estimator']
    assert model['method']=='ridge'
    rows = pd.DataFrame({'feature':model['features'],'median':est[0].statistics_,
                         'mean':est[1].mean_,'sd':est[1].scale_,'coefficient_thi_per_sd':est[-1].coef_})
    rows.sort_values('coefficient_thi_per_sd',key=abs,ascending=False).to_csv(
        OUT/'ridge_coefficients.csv',index=False)
    folds = pd.read_csv(DEV/'folds.csv')
    keys = ['V1_A','V1_B','V1_tree_B','refit_B',lock['winner']]
    show = folds[folds.model.isin(keys)].copy()
    show['model'] = show.model.replace({lock['winner']:'V2_raw'})
    show.to_csv(PKG/'development.csv',index=False)
    # Retain the original ranking on all dates alongside the reranked onset task.
    x = pd.read_parquet(DEV/'forward_predictions.parquet')
    rows = []
    for year,g in x.groupby('year'):
        for strategy,stats in all_night(g.copy()).items():
            rows.append(dict(year=year,policy=strategy,**stats))
    pd.DataFrame(rows).to_csv(OUT/'development_all_nights.csv',index=False)
    extra = pd.read_parquet(OUT/'sensitivity_413.parquet')
    comparison = []
    for year, data in [*x.groupby('year'), (2026,extra)]:
        all_dates = data[data.inputs & data.hot.notna()]
        risk = data[data.verified]
        k = len(all_dates)//10
        def hits(frame,key):
            chosen = frame.sort_values([key,'tie'],ascending=[False,True]).head(k)
            return int(chosen.onset.sum())
        comparison.append(dict(year=year,source='sensitivity_413' if year==2026 else 'development',
            k=k,events=int(risk.onset.sum()),V1_original=hits(all_dates,'V1_B'),
            V1_onsets_only=hits(risk,'V1_B'),V2_onsets_only=hits(risk,'V2')))
    pd.DataFrame(comparison).to_csv(PKG/'allocation.csv',index=False)


if __name__=='__main__':
    nested_check()
    periods()
    describe()
