from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests, json, hashlib, time, sys
import pandas as pd

ROOT=Path(__file__).resolve().parents[1]
IDS=['IDI0000WARR','IDI0000WIHH','IDI0000WIIH','IDU096741-1','IDU096745-1','IDU096749-1','IDU096933-1','IDU096937-1','IDU00096935','IDU00096747','IDU00096743']
YEARS=[2024,2025] if '--full' not in sys.argv else range(2013,2027)
if '--full' in sys.argv:
    IDS=sys.argv[sys.argv.index('--full')+1:]
def fetch(task):
    station,year=task
    name=f'GHCNh_{station}_{year}.parquet'
    path=ROOT/'data/raw'/name
    url=f'https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/access/by-year/{year}/parquet/{name}'
    if path.exists(): return {'file':name,'status':'cached','url':url,'sha256':hashlib.sha256(path.read_bytes()).hexdigest()}
    try:
        response=requests.get(url,timeout=(8,30))
        record={'file':name,'url':url,'status':response.status_code,'bytes':len(response.content),'retrieved_utc':pd.Timestamp.now(tz='UTC').isoformat()}
        if response.status_code==200:
            path.write_bytes(response.content)
            record['sha256']=hashlib.sha256(response.content).hexdigest()
            frame=pd.read_parquet(path)
            record['rows']=len(frame)
        print(name,record['status'],record.get('rows'),flush=True)
        return record
    except Exception as error:
        return {'file':name,'url':url,'status':str(error)}
records=list(ThreadPoolExecutor(4).map(fetch,[(s,y) for s in IDS for y in YEARS]))
(ROOT/'data/raw'/f'acquisition-{int(time.time())}.json').write_text(json.dumps(records,indent=2))
