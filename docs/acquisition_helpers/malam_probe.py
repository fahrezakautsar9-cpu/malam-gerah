from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests

ROOT = Path(r'C:\Users\fahreza kautsar\Documents\antigravity\malam-gerah')
for directory in ['data/raw','data/interim','data/processed','src','reports/figures','reports/tables','docs','models','config','dashboard_data','notebooks']:
    (ROOT / directory).mkdir(parents=True, exist_ok=True)

URLS = {
 'ghcnh-station-list.txt': 'https://www.ncei.noaa.gov/oa/global-historical-climatology-network/hourly/doc/ghcnh-station-list.txt',
 'ghcnh-list.xml':'https://www.ncei.noaa.gov/oa/global-historical-climatology-network?prefix=hourly/&delimiter=/',
 'jakarta_2024.csv': 'https://noaa-global-hourly-pds.s3.amazonaws.com/2024/96749099999.csv',
 'surabaya_2024.csv': 'https://noaa-global-hourly-pds.s3.amazonaws.com/2024/96935099999.csv',
}
def get_file(item):
    name, url = item
    try:
        r = requests.get(url, timeout=(8,20))
        print(name, r.status_code, len(r.content), flush=True)
        r.raise_for_status()
        (ROOT/'data/raw'/name).write_bytes(r.content)
        if name.endswith('.csv'):
            print(r.text.splitlines()[1][:180], flush=True)
        else:
            print(r.text[:500], flush=True)
    except requests.RequestException as e:
        print(name, type(e).__name__, flush=True)

list(ThreadPoolExecutor(4).map(get_file, URLS.items()))
