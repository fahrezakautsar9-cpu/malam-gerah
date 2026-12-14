"""Paired scores, calendar-block uncertainty, and probability diagnostics."""
import hashlib
import numpy as np
import pandas as pd
from sklearn.metrics import average_precision_score, brier_score_loss, roc_auc_score, precision_recall_curve, auc
from protocol_settings import CFG

SEED = CFG['seed']

def tie_key(identifier):
    return int(hashlib.sha256(f'{SEED}:{identifier}'.encode()).hexdigest()[:12],16)

def selected(scores, ties, fraction):
    n = len(scores)
    mask = np.zeros(n,dtype=bool)
    mask[np.lexsort((ties,-np.asarray(scores)))[:int(np.floor(fraction*n))]] = True
    return mask

def counts(y, choice):
    y=np.asarray(y,dtype=bool)
    choice=np.asarray(choice,dtype=bool)
    tp=int((y & choice).sum())
    fp=int((~y & choice).sum())
    fn=int((y & ~choice).sum())
    tn=int((~y & ~choice).sum())
    return dict(n=len(y),events=int(y.sum()),selections=int(choice.sum()),tp=tp,fp=fp,fn=fn,tn=tn,
                precision=tp/int(choice.sum()) if choice.any() else None,
                recall=tp/int(y.sum()) if y.any() else None)

def paired_summary(frame, fraction):
    valid=frame.dropna(subset=['y','score_A','score_B']).copy()
    for model in ['A','B']:
        valid[f'chosen_{model}']=False
        for _,group in valid.groupby('year'):
            valid.loc[group.index,f'chosen_{model}']=selected(group[f'score_{model}'],group.tie,fraction)
    a=counts(valid.y,valid.chosen_A)
    b=counts(valid.y,valid.chosen_B)
    actual=valid.y.astype(bool)
    extra=int((actual & valid.chosen_B & ~valid.chosen_A).sum())
    lost=int((actual & valid.chosen_A & ~valid.chosen_B).sum())
    assert a['selections']==b['selections']
    assert extra-lost==b['tp']-a['tp']
    k=a['selections']
    result=dict(budget=fraction,A=a,B=b,extra=extra,lost=lost,net=extra-lost,
                delta=100*(extra-lost)/k if k else None)
    result['both_found']=int((actual & valid.chosen_A & valid.chosen_B).sum())
    result['both_missed']=int((actual & ~valid.chosen_A & ~valid.chosen_B).sum())
    return result,valid

def probability_metrics(y,p):
    result={'n':len(y),'prevalence':float(np.mean(y)),'brier':float(brier_score_loss(y,p))}
    if len(np.unique(y))<2:
        result.update(average_precision=None,pr_auc_trapezoid=None,roc_auc=None)
        return result
    precision,recall,_=precision_recall_curve(y,p)
    result.update(average_precision=float(average_precision_score(y,p)),
                  pr_auc_trapezoid=float(auc(recall,precision)),roc_auc=float(roc_auc_score(y,p)))
    return result

def bootstrap(frame, fraction=0.1, block=CFG['bootstrap_blocks'][0], repetitions=CFG['bootstrap_repetitions']):
    rng=np.random.default_rng(SEED+block)
    groups=[g for _,g in frame.groupby('year')]
    values=[]
    for _ in range(repetitions):
        total_k=net=total_n=fp_diff=fn_diff=0
        for group in groups:
            size=len(group)
            starts=rng.integers(0,size-block+1,size=int(np.ceil(size/block)))
            indexes=(starts[:,None]+np.arange(block)).ravel()[:size]
            # Array slice preserves missing calendar days and the paired model sample.
            sample=group[['y','score_A','score_B','tie','signal_A','signal_B']].to_numpy(dtype=float)[indexes]
            sample=sample[np.isfinite(sample[:,:3]).all(axis=1)]
            if not len(sample): continue
            y=sample[:,0].astype(bool)
            sa=selected(sample[:,1],sample[:,3],fraction)
            sb=selected(sample[:,2],sample[:,3],fraction)
            total_k+=sa.sum()
            net+=(y & sb).sum()-(y & sa).sum()
            total_n+=len(y)
            da=sample[:,4].astype(bool)
            db=sample[:,5].astype(bool)
            fp_diff+=(~y & db).sum()-(~y & da).sum()
            fn_diff+=(y & ~db).sum()-(y & ~da).sum()
        if total_k and total_n:
            values.append([100*net/total_k,100*fp_diff/total_n,100*fn_diff/total_n])
    array=np.asarray(values)
    bounds=np.quantile(array,[0.025,0.975],axis=0)
    return {'block_days':block,'repetitions':repetitions,'valid_repetitions':len(values),
            'delta_ci95':bounds[:,0].tolist(),'daily_fp_difference_ci95':bounds[:,1].tolist(),
            'daily_fn_difference_ci95':bounds[:,2].tolist(),'seed':SEED+block}

def matched_pairs(frame):
    candidates=[]
    complete=frame.dropna(subset=['score_A','score_B','y','t_16','td_16','previous_strict'])
    for _,group in complete.groupby(['year','month']):
        rows=list(group.to_dict('records'))
        for i,left in enumerate(rows):
            for right in rows[i+1:]:
                dt=abs(left['t_16']-right['t_16'])
                dp=abs(left['previous_strict']-right['previous_strict'])
                dd=abs(left['td_16']-right['td_16'])
                gap=abs((pd.Timestamp(left['date'])-pd.Timestamp(right['date'])).days)
                if dt<=0.5 and dp<=1 and dd>=2 and gap>=7:
                    candidates.append((dt,dp,tie_key(left['night_id']+right['night_id']),left,right))
    candidates.sort(key=lambda item:item[:3])
    used=set()
    output=[]
    for dt,dp,_,left,right in candidates:
        if left['night_id'] in used or right['night_id'] in used: continue
        used.update([left['night_id'],right['night_id']])
        truth=np.sign(left['target_strict']-right['target_strict'])
        scores={}
        for model in ['A','B']:
            order=np.sign(left[f'score_{model}']-right[f'score_{model}'])
            scores[model]=None if truth==0 else (0.5 if order==0 else float(order==truth))
        output.append({'pair_id':f'pair-{len(output)+1:03d}','left':left['night_id'],'right':right['night_id'],
                       'temperature_difference':dt,'previous_thi_difference':dp,'scores':scores,
                       'selection':'predictors_only_disjoint_greedy'})
    return {'candidate_count':len(candidates),'unique_pairs':len(output),'pairs':output}
