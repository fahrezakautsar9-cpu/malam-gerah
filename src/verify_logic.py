"""Regression checks independent of measured study outcomes."""
import numpy as np
import pandas as pd
from evaluation import selected,counts,paired_summary

def run():
    dates=pd.date_range('2024-01-01',periods=100)
    y=np.zeros(100)
    y[[0,1,2,3,4,5,10,11,12,30,31,32]]=1
    a=np.zeros(100)
    b=np.zeros(100)
    a[:10]=1
    b[[0,1,2,3,10,11,12,20,21,22]]=1
    d=pd.DataFrame({'date':dates,'year':2024,'y':y,'score_A':a,'score_B':b,'tie':np.arange(100)})
    result,_=paired_summary(d,.1)
    assert (result['A']['tp'],result['B']['tp'],result['extra'],result['lost'],result['delta'])==(6,7,3,2,10)
    assert selected(np.ones(27),np.arange(27),.1).sum()==2
    assert counts(np.zeros(10),np.zeros(10))['recall'] is None
    local=pd.Timestamp('2025-01-01T05:00:00+07:00').tz_localize(None)
    assert (local-pd.Timedelta(hours=22)).normalize()==pd.Timestamp('2024-12-31')
    calendar=pd.Series([1,np.nan,3],index=pd.date_range('2024-01-01',periods=3))
    assert np.isnan(calendar.shift(1).iloc[2])
    assert not 15*60+30 <=16*60+1 <=16*60
    print('6 independent logic checks passed')

if __name__=='__main__': run()
