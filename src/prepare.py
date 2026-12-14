"""Audit source observations and build local-calendar nightly tables."""
from pathlib import Path
import json
import numpy as np
import pandas as pd

ROOT = Path(__file__).resolve().parents[1]
STATIONS = ['IDU096749-1', 'IDI0000WIHH', 'IDI0000WARR']
VARIABLES = ['temperature', 'dew_point_temperature']
ATTRIBUTES = ['Quality_Code', 'Source_Code', 'Source_Station_ID', 'Report_Type']

def quality_mask(frame, variable):
    code = frame[f'{variable}_Quality_Code'].fillna('').astype(str)
    source = frame[f'{variable}_Source_Code'].fillna('').astype(str)
    # Explicitly accepted legacy good flags. Lowercase GHCNh failure flags are rejected.
    good = code.eq('1')
    legacy_isd = source.isin(['313','314','315','322','335','343','344','346'])
    good |= legacy_isd & code.eq('5')
    return good & frame[variable].notna()

def clean(station):
    columns = ['STATION','DATE','LATITUDE','LONGITUDE','ELEVATION'] + VARIABLES
    columns += [f'{v}_{a}' for v in VARIABLES for a in ATTRIBUTES]
    frames = [pd.read_parquet(p, columns=columns) for p in sorted((ROOT/'data/raw').glob(f'GHCNh_{station}_*.parquet'))]
    raw = pd.concat(frames, ignore_index=True)
    raw['time'] = pd.to_datetime(raw.DATE, utc=True).dt.tz_convert('Asia/Jakarta')
    qa = raw.groupby(['temperature_Source_Code','temperature_Quality_Code','dew_point_temperature_Quality_Code'], dropna=False).size().reset_index(name='rows')
    qa.to_csv(ROOT/f'reports/tables/quality_{station}.csv',index=False)
    metadata = raw.groupby(['LATITUDE','LONGITUDE','ELEVATION'],dropna=False).agg(first=('DATE','min'),last=('DATE','max'),rows=('DATE','size')).reset_index()
    metadata.to_csv(ROOT/f'reports/tables/metadata_{station}.csv',index=False)
    raw['good_t'] = quality_mask(raw,'temperature')
    raw['good_td'] = quality_mask(raw,'dew_point_temperature')
    same_source = raw.temperature_Source_Code.eq(raw.dew_point_temperature_Source_Code) & raw.temperature_Source_Station_ID.eq(raw.dew_point_temperature_Source_Station_ID) & raw.temperature_Report_Type.eq(raw.dew_point_temperature_Report_Type)
    raw['valid'] = raw.good_t & raw.good_td & same_source & (raw.dew_point_temperature <= raw.temperature)
    duplicate = raw.duplicated('time',keep=False)
    raw['valid'] &= ~duplicate
    raw['good_t'] &= ~duplicate
    t,td = raw.temperature,raw.dew_point_temperature
    raw['rh'] = 100*np.exp(17.67*td/(td+243.5)-17.67*t/(t+243.5))
    raw['valid'] &= raw.rh.between(0,100)
    raw['thi'] = (0.8*t + raw.rh*t/500).where(raw.valid)
    raw['station'] = station
    raw['date'] = raw.time.dt.tz_localize(None).dt.normalize()
    raw['minutes'] = raw.time.dt.hour*60 + raw.time.dt.minute
    raw.to_parquet(ROOT/f'data/interim/observations_{station}.parquet',index=False)
    good = raw[raw.valid].copy()
    good['slot'] = good.time.dt.round('h')
    good['distance'] = (good.time-good.slot).abs().dt.total_seconds()
    hourly = good[good.distance<=900].sort_values(['slot','distance','time']).drop_duplicates('slot')
    local = hourly.slot.dt.tz_localize(None)
    hourly['night_date'] = (local-pd.Timedelta(hours=22)).dt.normalize()
    hourly['hour'] = local.dt.hour
    hourly = hourly[hourly.hour.isin([22,23,0,1,2,3,4,5])].copy()
    hourly['night_id'] = station+'_'+hourly.night_date.dt.strftime('%Y-%m-%d')
    hourly['dawn'] = hourly.hour.isin([3,4,5])
    agg = hourly.groupby('night_date').agg(n_hours=('thi','size'),thi=('thi','mean'),night_temperature=('temperature','mean'))
    dawn = hourly[hourly.dawn].groupby('night_date').agg(n_dawn=('thi','size'),dawn_thi=('thi','mean'))
    agg = agg.join(dawn)
    calendar = pd.date_range('2013-01-01','2025-12-31',name='date')
    nights = pd.DataFrame(index=calendar).join(agg)
    nights['strict'] = nights.n_hours.eq(8)
    nights['relaxed'] = nights.n_hours.ge(6) & nights.n_dawn.ge(2)
    for mode in ['strict','relaxed']:
        nights[f'target_{mode}'] = nights.thi.where(nights[mode])
        nights[f'previous_{mode}'] = nights[f'target_{mode}'].shift(1)
    for hour in [12,14,16]:
        afternoon = raw[raw.valid & raw.minutes.between(hour*60-30,hour*60)].sort_values('time').drop_duplicates('date',keep='last').set_index('date')
        nights[f't_{hour}'] = afternoon.temperature
        nights[f'td_{hour}'] = afternoon.dew_point_temperature
        nights[f'time_{hour}'] = afternoon.time
        t_only = raw[raw.good_t & raw.minutes.between(hour*60-30,hour*60)].sort_values('time').drop_duplicates('date',keep='last').set_index('date')
        nights[f't_only_{hour}'] = t_only.temperature
    nights['station']=station
    nights['night_id']=station+'_'+nights.index.strftime('%Y-%m-%d')
    nights['year']=nights.index.year
    nights['month']=nights.index.month
    nights['paired']=nights[['previous_strict','target_strict','t_16','td_16']].notna().all(axis=1)
    nights['reason']=np.select([nights.t_16.isna(),nights.previous_strict.isna(),nights.target_strict.isna()],['afternoon_missing_or_rejected','previous_night_incomplete','target_night_incomplete'],default='eligible')
    nights.reset_index().to_parquet(ROOT/f'data/processed/nightly_{station}.parquet',index=False)
    hourly.to_parquet(ROOT/f'data/processed/hourly_{station}.parquet',index=False)
    coverage = nights.groupby(['year','month']).agg(calendar_days=('paired','size'),eligible=('paired','sum'),target_complete=('strict','sum'),relaxed_complete=('relaxed','sum'))
    coverage['fraction']=coverage.eligible/coverage.calendar_days
    coverage.reset_index().to_csv(ROOT/f'reports/tables/coverage_{station}.csv',index=False)
    annual=nights.groupby('year').paired.agg(['sum','size','mean'])
    print(station, '\n',annual.to_string(), '\nmetadata locations',len(metadata),'duplicate rows',int(duplicate.sum()),flush=True)
    return nights.reset_index(),hourly

if __name__ == '__main__':
    results=[clean(station) for station in STATIONS]
    pd.concat([r[0] for r in results]).to_parquet(ROOT/'data/processed/nightly.parquet',index=False)
    pd.concat([r[1] for r in results]).to_parquet(ROOT/'data/processed/hourly.parquet',index=False)
