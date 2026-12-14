"""Publish V2 evidence separately from the V1 dashboard."""
import json

import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from features import V2, ROOT, sha, write_json
from evaluate import ART, PKG, OUT, load_locked


def plot():
    a = json.loads((PKG/'sensitivity_413/summary.json').read_text('utf8'))
    labels = ['V1 B','V2']
    names = ['V1_B','V2']
    navy,teal,orange = '#1a3548','#087967','#bd562d'
    plt.rcParams.update({'font.size':11,'text.color':navy,'axes.labelcolor':navy,
        'axes.spines.top':False,'axes.spines.left':False,'axes.spines.right':False,
        'axes.spines.bottom':False,'axes.titleweight':'bold','axes.titlecolor':navy})
    fig,axes=plt.subplots(1,2,figsize=(11,4.8),sharex=True)
    fig.subplots_adjust(left=.09,right=.98,top=.67,bottom=.29,wspace=.27)
    fig.text(.035,.91,'Awal episode gerah di Soekarno–Hatta',fontsize=19,weight='bold')
    fig.text(.035,.82,'Analisis tambahan  •  Januari–November 2026  •  180 malam terverifikasi, 40 awal episode')
    for ax,group,title in zip(axes,[a['fixed']['10']['models'],a['daily']],
                             ['18 pilihan per model','Ambang tetap tiap sore']):
        ax.set_title(title,loc='left',pad=12)
        ax.set_xlim(0,36)
        ax.set_ylim(-.65,1.65)
        ax.set_yticks([1,0],labels)
        ax.set_xticks([0,10,20,30])
        ax.set_axisbelow(True)
        ax.grid(axis='x',alpha=.2)
        ax.tick_params(length=0,pad=6,colors=navy)
        for i,key in enumerate(names):
            tp,fp=group[key]['tp'],group[key]['fp']
            for start,n,color in [(0,tp,teal),(tp,fp,orange)]:
                ax.barh(1-i,n,left=start,height=.55,color=color)
                ax.text(start+n/2,1-i,str(n),ha='center',va='center',weight='bold',color='white')
            ax.text(tp+fp+.7,1-i,str(tp+fp),va='center',color=navy)
    fig.text(.035,.14,'■  Awal episode ditemukan',color=teal,weight='bold')
    fig.text(.345,.14,'■  Alarm keliru',color=orange,weight='bold')
    fig.text(.035,.052,'Sumber 413 disertakan hanya pada analisis tambahan. Uji ketat V1 memiliki satu kejadian terverifikasi.',fontsize=10)
    for ext in ['png','svg']:
        fig.savefig(OUT/f'comparison.{ext}',dpi=155)
    plt.close(fig)
    folds=pd.read_csv(PKG/'development.csv')
    fig,ax=plt.subplots(figsize=(8,4.6))
    fig.subplots_adjust(left=.10,right=.96,top=.72,bottom=.21)
    fig.text(.05,.90,'Awal episode yang ditemukan saat validasi',weight='bold',fontsize=16)
    fig.text(.05,.81,'Tiap tahun memakai model yang dilatih hanya pada tahun sebelumnya dan lebih awal.',fontsize=10)
    x=np.arange(3)
    for shift,name,label,color in [(-.17,'V1_B','V1 B',navy),(.17,'V2_raw','V2',teal)]:
        values=folds[folds.model.eq(name)].sort_values('year')
        bars=ax.bar(x+shift,values.tp,.32,label=label,color=color)
        ax.bar_label(bars,padding=4)
    ax.set_xticks(x,[f'{r.year}\n{r.k} pilihan' for r in values.itertuples()])
    ax.set_yticks([0,5,10,15])
    ax.set_ylim(0,18)
    ax.set_axisbelow(True)
    ax.grid(axis='y',alpha=.18)
    ax.legend(ncols=2,frameon=False,loc='upper right')
    ax.tick_params(length=0,pad=5,colors=navy)
    fig.text(.05,.036,'Periode ini dipakai untuk memilih kandidat. Jumlah temuan belum mengukur kinerja pada data baru.',fontsize=9)
    for ext in ['png','svg']:
        fig.savefig(OUT/f'validation.{ext}',dpi=155)
    plt.close(fig)


if __name__=='__main__':
    lock,_ = load_locked()
    plot()
    methods = [path.read_text('utf8').strip() for path in
               [V2/'PROTOCOL.md',V2/'SOURCE_CHANGE.md',V2/'DATA.md']]
    text = '\n\n'.join(methods)
    for label,link in [('protokol V1','../docs/RESEARCH_PROTOCOL.md'),
                       ('Daftar sumber NOAA','results/ghcnh-source-list.pdf'),
                       ('Dokumentasi GHCNh','../data/raw/ghcnh_DOCUMENTATION.pdf')]:
        text=text.replace(f'[{label}]({link})',label)
    (PKG/'methods.md').write_text(text+'\n',encoding='utf8')
    filemeta = {p.relative_to(PKG).as_posix():dict(sha256=sha(p),bytes=p.stat().st_size)
                for p in sorted(PKG.rglob('*')) if p.is_file() and p.name!='manifest.json'}
    write_json(PKG/'manifest.json',dict(version='2.0',evidence='limited',
        station=lock['station'],label='Soekarno–Hatta, Tangerang',timezone='Asia/Jakarta',
        target='First night above training month P90 after a verified night at or below its own month P90',
        decision_time='16:00 WIB',test=lock['evaluation'],primary='summary.json',
        secondary='sensitivity_413/summary.json',status='research_only',
        winner=lock['winner'],model_sha256=sha(ART/'onset.joblib'),
        source='https://doi.org/10.25921/jp3d-3v19',files=filemeta))
