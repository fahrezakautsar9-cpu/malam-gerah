"""Secondary source-policy analysis in an isolated feature module, leaving V1/V2 frozen."""
import importlib.util

import pandas as pd
import numpy as np
from threadpoolctl import threadpool_limits

from features import ROOT, V2, STATION, sha, quality_mask, write_json
from evaluate import OUT, PKG, load_locked, predict_full, summarize


def additional_quality(frame, variable):
    explicit = quality_mask(frame, variable)
    new = (frame[variable+'_Source_Code'].eq('413') &
           frame[variable+'_Quality_Code'].fillna('').eq('') &
           frame[variable+'_Source_Station_ID'].eq('ICAO-WIII') &
           frame[variable+'_Report_Type'].isin(['FM15','FM16']) &
           frame[variable].notna()).fillna(False)
    bounds = {'temperature':(-5,55),'dew_point_temperature':(-20,45),
              'wind_speed':(0,80),'wind_direction':(0,360),'visibility':(0,150)}
    if variable in bounds:
        new &= pd.to_numeric(frame[variable],errors='coerce').between(*bounds[variable])
    return explicit | new.fillna(False)


def extended_data():
    # Load identical locked transforms with a single alternative input policy.
    spec = importlib.util.spec_from_file_location('sensitivity_features',V2/'features.py')
    feature_source = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(feature_source)
    feature_source.quality_mask = additional_quality
    return feature_source.build(final=True)


def source_audit():
    fields = ['DATE','LATITUDE','LONGITUDE','ELEVATION','temperature_Source_Code',
              'temperature_Quality_Code','temperature_Report_Type','temperature_Source_Station_ID']
    r = pd.read_parquet(ROOT/f'data/raw/GHCNh_{STATION}_2026.parquet',columns=fields)
    time = pd.to_datetime(r.DATE,utc=True).dt.tz_convert('Asia/Jakarta')
    r['month'] = time.dt.month
    n = r.temperature_Source_Code.eq('413')
    assert np.allclose(r.loc[n,['LATITUDE','LONGITUDE','ELEVATION']],[-6.12,106.65,8])
    assert r.loc[n,'temperature_Source_Station_ID'].eq('ICAO-WIII').all()
    assert time[n].min() == pd.Timestamp('2026-03-27 08:00',tz='Asia/Jakarta')
    r[r.month.le(11)].groupby(['month',*fields[4:]],dropna=False).size().rename(
        'observations').reset_index().to_csv(OUT/'source_audit.csv',index=False)


def analyze():
    lock, bundle = load_locked()
    source_audit()
    d, slots = extended_data()
    original = pd.read_parquet(OUT/'predictions.parquet')
    before = d.date.lt('2026-03-26')
    pd.testing.assert_frame_equal(d.loc[before],original.loc[before,d.columns])
    d = predict_full(d,bundle)
    result = summarize(d,bundle)
    result.update(evidence='post_hoc_source_sensitivity',winner=lock['winner'],
                  policy_sha256=sha(V2/'SOURCE_CHANGE.md'),source_doc_sha256=sha(OUT/'ghcnh-source-list.pdf'))
    dest = PKG/'sensitivity_413'
    dest.mkdir(exist_ok=True)
    d.to_parquet(OUT/'sensitivity_413.parquet',index=False)
    public_cols = pd.read_csv(PKG/'nights.csv',nrows=0).columns
    d[public_cols].to_csv(dest/'nights.csv',index=False)
    slots[['night','slot','time','t','td','heat','t_type']].to_csv(dest/'hourly.csv',index=False)
    write_json(dest/'summary.json',result)
    d.groupby('month').agg(calendar=('date','size'),inputs=('inputs','sum'),at_risk=('risk','sum'),
        verified=('verified','sum'),events=('onset','sum'),signals_V1_B=('signal_V1_B','sum'),
        signals_V2=('signal_V2','sum')).to_csv(dest/'coverage.csv')
    cols = bundle['fitted'][lock['winner']]['features']
    d[d.risk].groupby('month')[cols].agg(lambda c: c.notna().mean()).to_csv(OUT/'sensitivity_availability.csv')
    print('additional source:', result['verified'],result['onsets'])
    print({b:{m:r['tp'] for m,r in v['models'].items()} for b,v in result['fixed'].items()})
    print(result['uncertainty'][0]['intervals'])
    print('daily',{k:(v['tp'],v['fp'],v.get('unverified')) for k,v in result['daily'].items()})
    print('all',result['all_nights'])
    print('scores',{k:(v['average_precision'],v['brier']) for k,v in result['metrics'].items()})


if __name__=='__main__':
    with threadpool_limits(limits=2):
        analyze()
