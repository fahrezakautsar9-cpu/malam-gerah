import requests
from pathlib import Path
root=Path(r'C:/Users/fahreza kautsar/Documents/antigravity/malam-gerah')
for prefix in ['hourly/doc/','hourly/access/']:
    r=requests.get('https://www.ncei.noaa.gov/oa/global-historical-climatology-network',params={'prefix':prefix,'delimiter':'/'},timeout=20)
    print(r.text[:10000],flush=True)
    (root/'data/raw'/('list-'+prefix.split('/')[1]+'.xml')).write_text(r.text)
