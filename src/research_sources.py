"""Cache bibliographic search responses, not article bodies."""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import requests,json
ROOT=Path(__file__).resolve().parents[1]
QUERIES=['Heat wave trends in Southeast Asia during 1979–2018: The impact of humidity',
 'Heat Wave Trends in Southeast Asia: Comparison of Results From Observation and Reanalysis Data',
 'Evaluation and Statistical Correction of Area-Based Heat Index Forecasts That Drive a Heatwave Warning Service',
 'afternoon dew point nighttime humid heat prediction Jakarta']
def search(item):
    i,q=item
    out={'query':q,'date':'2026-12-13'}
    for source,url,params in [('crossref','https://api.crossref.org/works',{'query.bibliographic':q,'rows':3}),
                             ('openalex','https://api.openalex.org/works',{'search':q,'per-page':3})]:
        try:
            r=requests.get(url,params=params,timeout=(8,20))
            out[source]={'status':r.status_code,'response':r.json()}
        except Exception as error: out[source]={'error':type(error).__name__}
    (ROOT/f'docs/bibliography_search_{i}.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf8')
    cr=out.get('crossref',{}).get('response',{}).get('message',{}).get('items',[])
    if cr: print(q,'=>',cr[0].get('DOI'),cr[0].get('title'),flush=True)
if __name__=='__main__': list(ThreadPoolExecutor(2).map(search,enumerate(QUERIES)))
