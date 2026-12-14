"""Replay a 16:00 WIB decision with later observations removed from the input."""
import argparse
import importlib.util
import json

import numpy as np
import pandas as pd

from evaluate import load_locked, predict_full
from features import V2, END
from source_change import additional_quality


def replay(date, policy='strict'):
    date = pd.Timestamp(date)
    if policy not in ('strict','sensitivity_413') or not pd.Timestamp('2026-01-01')<=date<=END:
        raise ValueError('Use a calendar date from 2026-01-01 to 2026-11-30 and a listed policy.')
    lock,bundle = load_locked()
    cutoff = date.tz_localize('Asia/Jakarta')+pd.Timedelta(hours=16)
    spec = importlib.util.spec_from_file_location('cutoff_features',V2/'features.py')
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    if policy=='sensitivity_413':
        module.quality_mask = additional_quality
    read = module.observations

    def past_only(station,final):
        r = read(station,final)
        return r.loc[r.time.le(cutoff)].copy()

    module.observations = past_only
    features,_ = module.build(final=True)
    row = features.loc[features.date.eq(date)].copy()
    assert len(row)==1 and row.target.isna().all()
    info = dict(date=str(date.date()),policy=policy,info_cutoff=str(cutoff),mode='historical_replay')
    if not row.inputs.item():
        return dict(info,status='missing_weather_or_previous_night')
    if not row.risk.item():
        return dict(info,status='previous_night_already_hot')
    scores = predict_full(row,bundle).iloc[0]
    model = bundle['fitted'][lock['winner']]
    pipeline = model['estimator']
    fields = model['features']
    x = row[fields]
    z = pipeline[:-1].transform(x)[0]
    contributions = pd.Series(z*pipeline[-1].coef_,index=fields)
    pred = float(pipeline.predict(x)[0])
    assert np.isclose(pipeline[-1].intercept_+contributions.sum(),pred)
    details = {k:dict(score=float(scores[k]),cutoff=bundle['cutoffs'][k],
                      signal=bool(scores[k]>bundle['cutoffs'][k])) for k in ['V1_B','V2']}
    return dict(info,status='scored',models=details,predicted_thi=pred,
        threshold=float(scores.threshold),imputed=x.columns[x.iloc[0].isna()].tolist(),
        largest_standardized_terms_thi=contributions.sort_values(key=abs,ascending=False).head(5).to_dict())


if __name__=='__main__':
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument('date')
    cli.add_argument('--policy',choices=['strict','sensitivity_413'],default='strict')
    args = cli.parse_args()
    print(json.dumps(replay(args.date,args.policy),indent=2,allow_nan=False))
