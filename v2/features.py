"""Feature construction from local NOAA observations. No model fitting here."""
from pathlib import Path
import json
import hashlib
import sys

import numpy as np
import pandas as pd

V2 = Path(__file__).resolve().parent
ROOT = V2.parent
sys.path.insert(0, str(ROOT / 'src'))
from evaluation import tie_key
from prepare import quality_mask

STATION = 'IDU096749-1'
NEARBY = 'IDI0000WIHH'
END = pd.Timestamp('2026-11-30')
CUTOFF = 960
SEED = 20261213
REFERENCE = json.loads((ROOT / 'dashboard_data/summary.json').read_text('utf8'))
P90 = pd.Series({int(k): v for k, v in REFERENCE['thresholds'].items()})
BASE = ['sin_month','cos_month','previous','afternoon_t','afternoon_td']
THERMAL = BASE + ['threshold','margin','previous_temp','previous_td','prev_cooling',
                  'mean_margin_7','mean_margin_21','heat_16','t_16_12','td_16_12',
                  't_16_14','td_16_14','t_16_24','td_16_24','max_t','mean_heat','morning_t']
WEATHER = THERMAL + ['pressure','pressure_6h','pressure_24h','wind','east','north',
                      'wind_shift_n','wind_shift_e','cloud','cloud_mean','visibility',
                      'rain_report','storm_report','wind_16','spread']
REGIONAL = WEATHER + ['halim_t','halim_td','halim_heat','halim_drop','halim_rain']
GROUPS = {'base':BASE, 'thermal':THERMAL, 'weather':WEATHER, 'regional':REGIONAL}
EXTRA = ['wind_speed','wind_direction','sea_level_pressure','sky_cover_layer_1',
         'visibility','precipitation_3_hour','pres_wx_MW1']


def sha(p):
    return hashlib.sha256(p.read_bytes()).hexdigest()


def write_json(path, data):
    def native(x):
        if isinstance(x, (np.bool_,np.integer,np.floating)): return x.item()
        if isinstance(x, (pd.Timestamp, Path)): return str(x)
        raise TypeError(str(type(x)))
    path.write_text(json.dumps(data, indent=2, default=native, ensure_ascii=False,
                               allow_nan=False),encoding='utf8')


def snapshot():
    paths = [ROOT / f'data/raw/GHCNh_{s}_{year}.parquet'
             for s in [STATION,NEARBY] for year in range(2018,2027)]
    paths += [ROOT / f'models/{m}.joblib' for m in ['primary_A','primary_B','tree_B']]
    paths += [ROOT / 'dashboard_data/summary.json', ROOT / 'src/prepare.py',
              ROOT / 'src/evaluation.py', ROOT / 'config/protocol.json',
              V2 / 'features.py', V2 / 'training.py', V2 / 'PROTOCOL.md']
    return {p.relative_to(ROOT).as_posix():sha(p) for p in paths}


def observations(station, final):
    pair = ['temperature', 'dew_point_temperature']
    cols = ['DATE','STATION']
    for name in pair + EXTRA:
        cols += [name, name+'_Quality_Code', name+'_Source_Code', name+'_Source_Station_ID',
                 name+'_Report_Type']
    years = [2025, 2026] if final else range(2018,2026)
    r = pd.concat([pd.read_parquet(ROOT / f'data/raw/GHCNh_{station}_{year}.parquet',
                                   columns=cols) for year in years], ignore_index=True)
    assert r.STATION.eq(station).all()
    r['time'] = pd.to_datetime(r.DATE, utc=True).dt.tz_convert('Asia/Jakarta')
    r['date'] = r.time.dt.tz_localize(None).dt.normalize()
    start = '2025-11-30' if final else '2018-11-30'
    stop = '2026-12-01' if final else '2026-01-01'
    r = r[r.date.between(start,stop) & ~r.time.duplicated(keep=False)].sort_values('time').copy()
    r['minute'] = r.time.dt.hour*60 + r.time.dt.minute
    t, td = pair
    valid = quality_mask(r,t) & quality_mask(r,td) & r[td].le(r[t])
    for attr in ['_Source_Code','_Source_Station_ID','_Report_Type']:
        valid &= r[t+attr].eq(r[td+attr])
    r['t'] = r[t].where(valid)
    r['td'] = r[td].where(valid)
    r['rh'] = 100*np.exp(17.67*r.td/(r.td+243.5)-17.67*r.t/(r.t+243.5))
    r['heat'] = (.8*r.t + r.rh*r.t/500).where(r.rh.between(0,100))
    r['t_type'] = r.temperature_Report_Type
    for c in EXTRA:
        ok = quality_mask(r,c) & r[c+'_Source_Station_ID'].eq(
            'ICAO-WIII' if station==STATION else 'ICAO-WIHH')
        r[c] = r[c].where(ok)
    direction = pd.to_numeric(r.wind_direction,errors='coerce').astype(float)
    speed = r.wind_speed.where(r.wind_speed.ge(0))
    rad = np.deg2rad(direction.where(direction.between(1,360)))
    same = r.wind_direction_Report_Type.eq(r.wind_speed_Report_Type) & r.wind_direction_Source_Code.eq(r.wind_speed_Source_Code)
    r['wind'] = speed
    r['east'] = (-speed*np.sin(rad)).where(same).mask(speed.eq(0),0)
    r['north'] = (-speed*np.cos(rad)).where(same).mask(speed.eq(0),0)
    r['pressure'] = r.sea_level_pressure
    code = r.sky_cover_layer_1.str.extract(r'^(?:FEW|SCT|BKN|OVC|CLR|SKC):([0-8]|0[0-8])$',expand=False)
    r['cloud'] = pd.to_numeric(code,errors='coerce').astype(float)
    r['visibility'] = pd.to_numeric(r.visibility,errors='coerce').astype(float)
    # These are indicators of a positive recorded report. Missing mm is never set to zero.
    r['rain_report'] = (r.precipitation_3_hour.gt(0) |
                        r.pres_wx_MW1.str.contains('RA:|DZ:',na=False)).astype(float)
    r['storm_report'] = r.pres_wx_MW1.str.contains('TS:',na=False).astype(float)
    return r[['date','time','minute','t','td','heat','t_type','wind','east','north',
              'pressure','cloud','visibility','rain_report','storm_report','precipitation_3_hour']]


def nights(r, calendar):
    obs = r[r.heat.notna()].copy()
    obs['slot'] = obs.time.dt.round('h')
    obs['distance'] = (obs.time-obs.slot).abs().dt.total_seconds()
    obs = obs[obs.distance.le(900)].sort_values(['slot','distance','time']).drop_duplicates('slot')
    obs['hour'] = obs.slot.dt.hour
    obs['night'] = (obs.slot.dt.tz_localize(None)-pd.Timedelta(hours=22)).dt.normalize()
    obs = obs[obs.hour.isin([22,23,0,1,2,3,4,5])]
    agg = obs.groupby('night').agg(n_hours=('heat','size'),target=('heat','mean'),
                                   temp=('t','mean'),td=('td','mean'),last=('time','max'))
    agg = agg.reindex(calendar)
    ok = agg.n_hours.eq(8)
    slots = obs.pivot(index='night',columns='hour',values='t')
    agg['cooling'] = slots[22]-slots[5]
    agg.loc[~ok, ['target','temp','td','cooling']] = np.nan
    return agg, obs


def latest(r, hour, field='heat', minutes=30):
    subset = r[r.minute.between(60*hour-minutes,60*hour) & r[field].notna()]
    return subset.drop_duplicates('date',keep='last').set_index('date')


def build(final=False):
    r = observations(STATION,final)
    nearby = observations(NEARBY,final)
    year = 2026 if final else 2019
    end = END if final else pd.Timestamp('2025-12-31')
    start = pd.Timestamp(year,1,1)
    calendar = pd.date_range(start-pd.Timedelta(days=30),end,name='date')
    agg, slots = nights(r, calendar)
    d = pd.DataFrame(index=calendar)
    d['year'],d['month'] = calendar.year, calendar.month
    d['threshold'] = d.month.map(P90)
    d['previous'] = agg.target.shift(1)
    d['prev_threshold'] = pd.Series((calendar-pd.Timedelta(days=1)).month,index=calendar).map(P90)
    d['margin'] = d.previous - d.prev_threshold
    d['previous_temp'] = agg.temp.shift(1)
    d['previous_td'] = agg.td.shift(1)
    d['prev_cooling'] = agg.cooling.shift(1)
    d['last_previous'] = agg['last'].shift(1)
    for w in (7,21):
        d[f'mean_margin_{w}'] = d.margin.rolling(w,min_periods=w//2).mean()
    d['sin_month'] = np.sin(2*np.pi*d.month/12)
    d['cos_month'] = np.cos(2*np.pi*d.month/12)
    d['night_id'] = STATION + '_' + calendar.strftime('%Y-%m-%d')
    d['tie'] = d.night_id.map(tie_key)
    day = r[r.minute.between(360,CUTOFF)]
    near = nearby[nearby.minute.between(360,CUTOFF)]
    a = latest(day,16)
    d['afternoon_t'],d['afternoon_td'] = a.t,a.td
    d['time_16'],d['heat_16'] = a.time,a.heat
    for hour in (12,14):
        past = latest(day,hour)
        for field in ['t','td']:
            d[f'{field}_16_{hour}'] = a[field]-past[field]
    d['t_16_24'] = d.afternoon_t.diff()
    d['td_16_24'] = d.afternoon_td.diff()
    d['spread'] = d.afternoon_t-d.afternoon_td
    d['max_t'] = day.groupby('date').t.max()
    d['mean_heat'] = day[day.minute.ge(600)].groupby('date').heat.mean()
    d['morning_t'] = day[day.minute.le(540)].groupby('date').t.mean()
    d['pressure'] = latest(day,16,'pressure').pressure
    d['pressure_6h'] = d.pressure-latest(day,10,'pressure').pressure
    d['pressure_24h'] = d.pressure.diff()
    d['wind_16'] = latest(day,16,'wind').wind
    d['cloud'] = latest(day,16,'cloud').cloud
    early = day[day.minute.between(480,660)].groupby('date')
    afternoon = day[day.minute.ge(840)].groupby('date')
    for c in ['wind','north','east','visibility']:
        d[c] = afternoon[c].mean()
    for c in ['north','east']:
        d['wind_shift_'+c[0]] = d[c]-early[c].mean()
    d['cloud_mean'] = afternoon.cloud.mean()
    for field in ['rain_report','storm_report']:
        d[field] = day.groupby('date')[field].max()
    d['rain_mm_reported'] = day.groupby('date').precipitation_3_hour.count().gt(0)
    h = latest(near,16,minutes=90)
    d['halim_time'] = h.time
    d['halim_t'],d['halim_td'],d['halim_heat'] = h.t,h.td,h.heat
    d['halim_drop'] = h.t-latest(near,12,minutes=90).t
    d['halim_rain'] = near.groupby('date').rain_report.max()
    d['last_day_obs'] = day.groupby('date').time.max()
    d['last_near_obs'] = near.groupby('date').time.max()
    d['target'] = agg.target
    d['n_hours'] = agg.n_hours.fillna(0).astype(int)
    d['hot'] = d.target.gt(d.threshold).astype(float).where(d.target.notna())
    d['inputs'] = d[BASE].notna().all(axis=1)
    d['risk'] = d.inputs & d.margin.le(0)
    d['verified'] = d.risk & d.hot.notna()
    d['onset'] = d.hot.where(d.verified)
    d = d.loc[start:end].copy()
    assert d.index.is_unique and d.columns.is_unique
    for c in ['last_day_obs','last_near_obs','last_previous','time_16','halim_time']:
        assert ((d[c].dt.tz_localize(None) - d.index).dropna().dt.total_seconds() <= CUTOFF*60).all()
    if not final:
        old = pd.read_parquet(ROOT / f'data/processed/nightly_{STATION}.parquet').set_index('date').loc[start:end]
        for c,b in [('target','target_strict'),('previous','previous_strict'),
                    ('afternoon_t','t_16'),('afternoon_td','td_16')]:
            np.testing.assert_allclose(d[c],old[b],equal_nan=True)
        np.testing.assert_allclose(d.loc[:'2022'].groupby('month').target.quantile(.9),P90)
    return d.reset_index(), slots[slots.night.between(start,end)].copy()
