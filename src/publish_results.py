"""Create reports, research figures and a versioned dashboard data package."""
from pathlib import Path
import hashlib,json,platform,importlib.metadata
import numpy as np
import pandas as pd
import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from analyze import ROOT,dump
from evaluation import tie_key

def write(name,text):
    (ROOT/name).write_text(text.strip()+'\n',encoding='utf8')

def table(frame):
    header='| '+' | '.join(map(str,frame.columns))+' |\n'
    sep='| '+' | '.join(['---']*len(frame.columns))+' |\n'
    rows=['| '+' | '.join(str(v) for v in row)+' |' for row in frame.itertuples(index=False,name=None)]
    return header+sep+'\n'.join(rows)

def save_figure(name):
    plt.tight_layout()
    plt.savefig(ROOT/f'reports/figures/{name}.png',dpi=170,bbox_inches='tight')
    plt.savefig(ROOT/f'reports/figures/{name}.svg',bbox_inches='tight')
    plt.close()

def main():
    package=ROOT/'dashboard_data'
    summary=json.loads((package/'summary.json').read_text(encoding='utf8'))
    checks=json.loads((package/'checks.json').read_text(encoding='utf8'))
    pairs=json.loads((package/'pairs.json').read_text(encoding='utf8'))
    all_nights=pd.read_parquet(ROOT/'data/processed/nightly.parquet')
    station=all_nights[all_nights.station.eq('IDU096749-1') & all_nights.year.between(2019,2025)].copy()
    train=station[station.year.le(2022)].copy()
    test=pd.read_csv(package/'nights.csv',parse_dates=['date'])
    verified=test.dropna(subset=['score_A','score_B','y']).copy()
    for model in ['A','B']:
        test[f'rank_{model}']=np.nan
        for year,group in verified.groupby('year'):
            indexes=group.sort_values([f'score_{model}','tie'],ascending=[False,True]).index
            test.loc[indexes,f'rank_{model}']=np.arange(1,len(group)+1)
    test.to_csv(package/'nights.csv',index=False)
    coverage=pd.concat([pd.read_csv(p).assign(station=p.stem.replace('coverage_','')) for p in (ROOT/'reports/tables').glob('coverage_*.csv')])
    coverage.to_csv(package/'coverage.csv',index=False)
    hourly=pd.read_parquet(ROOT/'data/processed/hourly_IDU096749-1.parquet')
    hourly=hourly[hourly.night_date.dt.year.isin([2024,2025])]
    destination=package/'hourly/IDU096749-1'
    destination.mkdir(parents=True,exist_ok=True)
    cols=['night_id','night_date','slot','time','hour','temperature','dew_point_temperature','rh','thi','temperature_Source_Code','temperature_Report_Type','temperature_Quality_Code','dew_point_temperature_Quality_Code']
    for year,group in hourly.groupby(hourly.night_date.dt.year):
        group[cols].to_csv(destination/f'{year}.csv',index=False)
    pair_scores={m:float(np.mean([p['scores'][m] for p in pairs['pairs'] if p['scores'][m] is not None])) for m in ['A','B']}
    pairs['accuracy']=pair_scores
    pairs['effective_pairs']=sum(p['scores']['A'] is not None for p in pairs['pairs'])
    pairs['represented_test_dates']=pairs['unique_pairs']*2
    dump(package/'pairs.json',pairs)
    fixed=summary['fixed_budget']
    ci=summary['bootstrap']['delta_ci95']
    daily=summary['daily']
    headline=f"Pada {fixed['A']['n']} malam uji di Soekarno–Hatta (2024–2025), kedua model memilih {fixed['A']['selections']} malam dan masing-masing menemukan {fixed['A']['tp']} dari {fixed['A']['events']} kejadian gerah. Tambahan titik embun menemukan {fixed['extra']} kejadian baru, tetapi kehilangan {fixed['lost']} kejadian lain. Selisih bersih {fixed['net']} malam."
    uncertainty=f"Selisih per 100 pilihan adalah {fixed['delta']:.2f}, dengan interval bootstrap 95% [{ci[0]:.2f}, {ci[1]:.2f}]. Data belum menentukan arah manfaat. Interval masih kompatibel dengan kerugian maupun manfaat yang berarti menurut batas kerja ±5."
    daily_story=f"Pada simulasi sore di tanggal yang bisa diverifikasi, A menghasilkan {daily['A']['selections']} sinyal, {daily['A']['tp']} benar dan {daily['A']['fp']} keliru. B menghasilkan {daily['B']['selections']} sinyal, {daily['B']['tp']} benar dan {daily['B']['fp']} keliru. B menemukan {daily['B']['tp']-daily['A']['tp']} kejadian tambahan bersama {daily['B']['fp']-daily['A']['fp']} alarm keliru tambahan."
    limits='Studi eksploratif satu stasiun bandara dengan tujuh tahun data dan dua tahun uji. Kondisi di dalam rumah, kualitas tidur dan dampak kesehatan tidak diukur. Waktu penerimaan laporan, riwayat instrumen lengkap dan homogenitas lingkungan belum terverifikasi. Data hilang dapat menimbulkan bias seleksi. Hasil Surabaya belum dapat direplikasi karena kelengkapan tidak memenuhi protokol. Model menggunakan observasi yang telah melalui pengolahan retrospektif NOAA.'
    dump(package/'research_findings.json',{'status':'PARTIALLY READY','core_ready':True,'headline':headline,'uncertainty':uncertainty,'daily':daily_story,'limitations':limits,'evidence':'exploratory','replication':'not_eligible','pairs':pair_scores})
    yearly=pd.DataFrame([{'tahun':x['year'],'N':x['A']['n'],'gerah':x['A']['events'],'K':x['A']['selections'],'TP_A':x['A']['tp'],'TP_B':x['B']['tp'],'net':x['net']} for x in summary['yearly']])
    sensitivity=pd.DataFrame([{'analisis':x['name'],'N':x['fixed_budget']['A']['n'],'delta':round(x['fixed_budget']['delta'],3),'CI_bawah':round(x['bootstrap']['delta_ci95'][0],3),'CI_atas':round(x['bootstrap']['delta_ci95'][1],3)} for x in checks['experiments']])
    sensitivity.to_csv(ROOT/'reports/tables/sensitivity.csv',index=False)
    yearly.to_csv(ROOT/'reports/tables/yearly_performance.csv',index=False)
    pd.DataFrame(summary['coefficients']).to_csv(ROOT/'reports/tables/logistic_coefficients.csv',index=False)
    metrics=pd.DataFrame(summary['probability']).T.reset_index(names='model')
    metrics.to_csv(ROOT/'reports/tables/model_metrics.csv',index=False)
    # Training-only descriptive analysis preserves the held-out development boundary.
    variables=['t_16','td_16','previous_strict','target_strict','dawn_thi','night_temperature']
    descriptives=train[variables].describe().round(3)
    descriptives.to_csv(ROOT/'reports/tables/training_descriptives.csv')
    correlation=train[variables].corr()
    correlation.to_csv(ROOT/'reports/tables/training_correlations.csv')
    train.groupby('month')[variables].mean().to_csv(ROOT/'reports/tables/training_monthly_means.csv')
    training_hours=pd.read_parquet(ROOT/'data/interim/observations_IDU096749-1.parquet')
    training_hours=training_hours[training_hours.time.dt.year.between(2019,2022) & training_hours.valid]
    training_hours.groupby(training_hours.time.dt.hour)[['temperature','dew_point_temperature','rh','thi']].agg(['mean','std','count']).to_csv(ROOT/'reports/tables/training_hourly_cycle.csv')
    annual=station.groupby('year').agg(calendar=('paired','size'),complete=('paired','sum'),target_complete=('strict','sum'),thi_mean=('target_strict','mean'))
    annual.to_csv(ROOT/'reports/tables/annual_coverage.csv')
    missing=pd.DataFrame({'complete':station.paired,'month':station.month,'t_16':station.t_16}).groupby('complete').agg(n=('month','size'),afternoon_temperature_mean=('t_16','mean'))
    missing.to_csv(ROOT/'reports/tables/missingness_comparison.csv')
    plt.rcParams.update({'font.size':10,'axes.spines.top':False,'axes.spines.right':False})
    train[variables].hist(figsize=(11,7),bins=25,color='#27656a')
    save_figure('training_distributions')
    plt.figure(figsize=(8,4))
    for sid,group in coverage.query('year>=2019').groupby('station'):
        annual_cov=group.groupby('year')[['eligible','calendar_days']].sum()
        plt.plot(annual_cov.index,annual_cov.eligible/annual_cov.calendar_days,label=sid,marker='o')
    plt.axhline(.75,color='grey',linestyle='--',label='Batas kelengkapan 75%')
    plt.ylabel('Proporsi tanggal valid bersama');plt.legend(fontsize=8)
    save_figure('station_coverage')
    plt.figure(figsize=(8,5));plt.imshow(correlation,vmin=-1,vmax=1,cmap='RdBu_r');plt.colorbar(label='Pearson r')
    plt.xticks(range(len(variables)),variables,rotation=35,ha='right');plt.yticks(range(len(variables)),variables)
    save_figure('training_correlations')
    plt.figure(figsize=(8,4))
    cycle=training_hours.groupby(training_hours.time.dt.hour)[['temperature','dew_point_temperature','thi']].mean()
    for label in cycle:
        plt.plot(cycle.index,cycle[label],label=label)
    plt.xlabel('Jam WIB');plt.ylabel('Rata-rata suhu °C atau poin THI');plt.legend();save_figure('training_hourly_cycle')
    plt.figure(figsize=(8,4))
    for label in ['A','B']:
        c=pd.DataFrame(summary['calibration'][label]);plt.plot(c.predicted,c.observed,'o-',label=f'Model {label}')
    plt.plot([0,1],[0,1],'--',color='grey');plt.xlabel('Probabilitas prediksi rata-rata');plt.ylabel('Proporsi kejadian aktual');plt.legend()
    save_figure('calibration_test')
    plt.figure(figsize=(9,5))
    positions=np.arange(len(sensitivity));plt.errorbar(sensitivity.delta,positions,xerr=[sensitivity.delta-sensitivity.CI_bawah,sensitivity.CI_atas-sensitivity.delta],fmt='o',color='#27656a')
    plt.yticks(positions,sensitivity.analisis);plt.axvline(0,color='grey',linestyle='--');plt.xlabel('Tambahan kejadian per 100 pilihan, interval 95%')
    save_figure('sensitivity_intervals')
    plt.figure(figsize=(7,4));plt.bar(['Keduanya','Hanya B','Hanya A','Terlewat keduanya'],[fixed['both_found'],fixed['extra'],fixed['lost'],fixed['both_missed']],color=['#27656a','#4477aa','#cc6677','#888888']);plt.ylabel('Jumlah malam gerah aktual')
    save_figure('selection_changes')
    if pairs['pairs']:
        first=pairs['pairs'][0]
        plt.figure(figsize=(8,4))
        for night_id in [first['left'],first['right']]:
            rows=hourly[hourly.night_id.eq(night_id)].sort_values('slot')
            plt.plot(range(len(rows)),rows.thi,'o-',label=night_id[-10:])
        plt.xticks(range(8),['22','23','00','01','02','03','04','05']);plt.xlabel('Jam WIB');plt.ylabel('THI per jam');plt.legend();save_figure('first_matched_pair')
    # Post-test distribution comparison is descriptive and cannot tune the model.
    plt.figure(figsize=(8,4))
    for year,group in verified.groupby('year'):
        plt.hist(group.target_strict,bins=25,alpha=.5,label=str(year))
    plt.xlabel('THI malam aktual');plt.ylabel('Jumlah malam');plt.legend();save_figure('test_year_distributions')
    raw_count=sum(len(pd.read_parquet(p,columns=['DATE'])) for p in (ROOT/'data/raw').glob('GHCNh_*.parquet'))
    write('reports/EXECUTIVE_SUMMARY.md',f'# Malam Gerah\n\n{headline}\n\n{uncertainty}\n\n{daily_story}\n\nDari {pairs["unique_pairs"]} pasangan sore dengan kondisi awal serupa, ketepatan urutan intensitas malam A {pair_scores["A"]:.1%}, B {pair_scores["B"]:.1%}. Ini evaluasi sekunder pada subset yang terpilih menurut prediktor.\n\n{limits}\n\nStatus PARTIALLY READY. Data inti Soekarno–Hatta siap untuk Antigravity. Replikasi Surabaya belum tersedia.')
    write('reports/KEY_FINDINGS.md',f'# Temuan utama\n\n{headline}\n\n{uncertainty}\n\n{daily_story}\n\n'+table(yearly)+'\n\nSeluruh interval sensitivitas yang dihitung mencakup nol. Perubahan arah antartahun perlu ditampilkan bersama hasil gabungan. Brier score B lebih rendah, sementara Average Precision hampir sama. Itu tidak cukup untuk menetapkan manfaat keputusan utama.')
    write('reports/LIMITATIONS.md','# Keterbatasan\n\n'+limits+'\n\nKelompok kejadian ditentukan secara relatif per bulan. P90 tidak berarti selalu 10% kejadian pada periode uji. Bootstrap bersyarat pada model yang sudah dilatih. Dua tahun uji membatasi cakupan perubahan iklim dan pola musiman. Pelatihan tidak menyediakan cukup tahun untuk expanding-window dengan minimal 100 malam per bulan. Penelusuran literatur belum membuktikan prioritas dunia. Kandidat sumber NOAA yang ditolak tidak menyatakan seluruh sumber Indonesia tidak tersedia. ERA5 tambahan belum dijalankan karena bukan syarat analisis inti.')
    write('reports/MODEL_EVALUATION.md','# Evaluasi model\n\n'+headline+'\n\n'+table(metrics.round(5))+'\n\n'+table(yearly)+'\n\n'+daily_story+'\n\nMetrik PR-AUC memakai integrasi trapezoid kurva precision-recall. Average Precision dilaporkan terpisah. ROC-AUC bersifat tambahan. Skor probabilitas mentah diperiksa pada kurva kalibrasi, tanpa koreksi berbasis data uji.\n\nSeluruh konfigurasi, ambang dan rincian tersimpan dalam tables/primary.json serta dashboard_data/checks.json.')
    write('reports/STATISTICAL_ANALYSIS.md','# Ketidakpastian dan ketahanan\n\n'+uncertainty+'\n\n'+table(sensitivity)+'\n\nBlok bergerak 14 hari kalender, 2.000 replikasi berpasangan. Kalender kosong dipertahankan, K dihitung ulang. Sensitivitas 7/28 hari dan jatah 5/20% tersedia di tables/primary.json. Tidak ada koreksi pengujian ganda untuk analisis eksploratif.\n\nInterval untuk perbedaan alarm keliru per 100 malam dan kejadian terlewat per 100 malam tersimpan pada bootstrap.daily_fp_difference_ci95 dan daily_fn_difference_ci95. Skor di luar kapasitas utama bukan dasar untuk mengganti kesimpulan utama.')
    lag1=train.set_index('date').target_strict.autocorr(lag=1)
    write('reports/EDA_REPORT.md',f'# EDA\n\nDeskripsi pengembangan dibatasi pada 2019–2022. Terdapat {len(train)} tanggal kalender dan {train.paired.sum()} tanggal lengkap bersama. Korelasi lag satu THI malam {lag1:.3f}, dihitung pada indeks harian penuh.\n\nDistribusi prediktor, THI malam, dini hari dan suhu malam tersedia di figures/training_distributions.png. Korelasi antarvariabel di tables/training_correlations.csv dan figures/training_correlations.png. Deskriptif lengkap di tables/training_descriptives.csv.\n\nPemeriksaan kehilangan data tersedia di tables/missingness_comparison.csv. Hubungan kehilangan data dengan suhu yang teramati hanya diagnostik, tidak dapat mengesampingkan kehilangan yang bergantung pada cuaca tak teramati. Perbedaan distribusi 2024 dan 2025 dibuat setelah evaluasi sebagai deskripsi, tanpa mengubah model.')
    write('reports/DATA_QUALITY_REPORT.md',f'# Audit kualitas\n\n{raw_count:,} baris sumber GHCNh dalam file kandidat yang tersimpan. Metadata, data mentah, log unduhan dan checksum dipertahankan. Unit T/Td adalah °C dan waktu UTC dikonversi ke WIB. Dua sampel ISD 2024 hanya untuk pemeriksaan akses dan tidak digabungkan ke dataset analitis.\n\n'+table(annual.reset_index().round(4))+'\n\nBendera good 1 diterima untuk sumber NOAA 223. Kode calculated 4, unknown, suspect, error dan lowercase failure dikeluarkan. Daftar bendera semua sumber ada di tables/quality_*.csv. Data T dan Td harus berasal dari ID sumber dan tipe laporan yang sama. Seluruh tanggal kalender dipertahankan, sehingga kehilangan data tidak bergeser menjadi hari sebelumnya.\n\nSumber koordinat konstan pada tiga kandidat utama. Ini belum memverifikasi riwayat pemindahan instrumen. Tabel metadata mencantumkan lokasi dan rentang tahun. Ekspor coverage meliputi jumlah tahap target lengkap, target longgar dan pasangan lengkap. Kolom reason serta masukan kosong memungkinkan rekonstruksi alasan tanggal dikeluarkan.')
    write('reports/STATION_SELECTION.md','# Pemilihan stasiun\n\nSebelas ID ditemukan dari daftar stasiun berdasarkan nama Jakarta, Halim, Soekarno–Hatta, Surabaya dan Juanda. Sampel 2024–2025 diperiksa terlebih dahulu, lalu tiga seri dengan rekaman subharian memadai diunduh 2013–2026. Log acquisition-*.json mencatat termasuk respons 404. Tidak dilakukan penyambungan ID.\n\nSoekarno–Hatta (IDU096749-1) dipilih dengan koordinat arsip −6.12, 106.65, elevasi 8 m. Seri 2014–2016 gagal 75% pasangan tahunan dan Mei 2018 gagal 50% bulanan. Rentang terbaru yang lolos dalam audit adalah 2019–2025. Empat tahun latih memenuhi minimal 100 target lengkap per bulan kalender.\n\nHalim tidak memiliki malam lengkap memadai sepanjang rentang yang diperiksa. Juanda hanya melampaui 75% pasangan pada 2024–2025. Kedua kandidat tidak memenuhi tujuh tahun berurutan untuk replikasi. Analisis metropolitan Jakarta merujuk observasi bandara di Tangerang, bukan representasi seluruh wilayah. Audit cakupan Surabaya tetap tersedia.')
    sections=[('Executive Summary',headline+'\n\n'+uncertainty),('Abstract','Benchmark eksploratif tambahan informasi Td sore menggunakan observasi GHCNh. Dua regresi logistik dinilai pada tahun terpisah secara kronologis. '+daily_story),('Background','Kelembapan dan panas malam telah banyak dikaji. Penelitian ini menilai nilai tambah satu informasi pada keputusan yang terukur.'),('Research Questions','Pertanyaan utama adalah tambahan malam gerah yang tertangkap pada jatah sama. Pertanyaan sekunder mencakup pasangan sore, dini hari, waktu keputusan dan kompleksitas model.'),('Literature Review','Lihat ../docs/LITERATURE_REVIEW.md dan metadata pencarian yang tersimpan.'),('Research Contribution','Benchmark transparan yang mempertahankan tanggal, kapasitas dan evaluasi berpasangan serta mengungkap pertukaran kejadian.'),('Dataset and Data Quality',f'Soekarno–Hatta 2019–2025. {summary["n_train"]} sampel pelatihan berpasangan, {summary["n_validation_input"]} tanggal validasi dengan masukan lengkap, dan {fixed["A"]["n"]} malam uji terverifikasi. Lihat DATA_QUALITY_REPORT.md.'),('Methodology','THI tiap jam diagregasi 22.00–05.00. P90 bulanan dibekukan dari 2019–2022. Validasi 2023, uji 2024–2025. Regresi logistik C=1 dan standardisasi latih. Model A menggunakan musim, THI malam sebelumnya dan suhu sore, B menambahkan Td sore. Bootstrap blok berpasangan 2.000 replikasi.'),('Exploratory Data Analysis',f'Korelasi lag satu THI malam pada data latih {lag1:.3f}. Lihat EDA_REPORT.md.'),('Statistical Findings',uncertainty+'\n\n'+table(sensitivity)),('Model Performance',table(metrics.round(5))+'\n\n'+table(yearly)),('Model Explainability','Koefisien dan odds ratio per satu simpangan baku latih tersedia di tables/logistic_coefficients.csv. Interpretasi bersifat kondisional dan dipengaruhi korelasi prediktor. Perubahan pilihan per tanggal tersedia di dashboard_data/nights.csv.'),('Robustness Analysis','P95, dini hari, suhu tanpa kelembapan, kelengkapan longgar, RH sore dan model pohon sudah dihitung. Semua interval delta pada analisis tersebut mencakup nol. Analisis waktu keputusan memakai tanggal bersama dan tersimpan pada tables/lead_time.json.'),('Failure Analysis',f'B menambahkan {fixed["extra"]} dan kehilangan {fixed["lost"]} kejadian. {fixed["both_missed"]} kejadian dilewatkan keduanya pada jatah 10%. Kegagalan juga diperlihatkan pada contoh tanggal, tanpa memilih hanya contoh keberhasilan.'),('Geographic Replication','Juanda gagal kelayakan seri panjang. Tidak ada estimasi transfer atau manfaat prediktif Surabaya yang dilaporkan.'),('Discussion',daily_story+f'\n\nPada {pairs["unique_pairs"]} pasangan sore, ketepatan urutan A {pair_scores["A"]:.1%}, B {pair_scores["B"]:.1%}. Subset pasangan dapat berbeda dari tujuan memilih kejadian ekstrem pada seluruh tanggal.'),('Practical Implications','Nilai informasi perlu dilihat bersama kapasitas sinyal dan jumlah kesalahan. Penambahan kejadian yang tertangkap dalam simulasi sore dibarengi tambahan alarm keliru. Penerapan memerlukan biaya kesalahan, latensi observasi dan validasi prospektif.'),('Limitations',limits),('Conclusion',headline+'\n\n'+uncertainty),('References','Rujukan dan tautan tersimpan di ../docs/LITERATURE_REVIEW.md. Data NOAA GHCNh https://doi.org/10.25921/jp3d-3v19. Protokol dan rumus terdapat di ../docs/RESEARCH_PROTOCOL.md.')]
    write('reports/FINAL_RESEARCH_REPORT.md','# Malam Gerah · Hasil penelitian eksploratif\n\n'+'\n\n'.join(f'## {i}. {title}\n\n{text}' for i,(title,text) in enumerate(sections,1)))
    notebook={'nbformat':4,'nbformat_minor':5,'metadata':{'kernelspec':{'display_name':'Python 3','language':'python','name':'python3'}},'cells':[{'cell_type':'markdown','metadata':{},'source':['# Malam Gerah\n','Buka dari folder notebooks. Semua analisis dapat direproduksi melalui src/prepare.py, src/analyze.py dan src/publish_results.py.']},{'cell_type':'code','execution_count':None,'metadata':{},'outputs':[],'source':['from pathlib import Path\n','import json, pandas as pd\n',"root = Path.cwd().parent if Path.cwd().name == 'notebooks' else Path.cwd()\n", "nightly = pd.read_parquet(root / 'data/processed/nightly.parquet')\n", "nightly.groupby(['station','year']).paired.agg(['sum','size','mean'])"]},{'cell_type':'code','execution_count':None,'metadata':{},'outputs':[],'source':["summary = json.loads((root/'dashboard_data/summary.json').read_text(encoding='utf8'))\n","pd.DataFrame(summary['probability']).T"]}]}
    dump(ROOT/'notebooks/01_research_review.ipynb',notebook)
    methods=(ROOT/'docs/RESEARCH_PROTOCOL.md').read_text(encoding='utf8')+'\n\n'+(ROOT/'docs/DATA_DICTIONARY.md').read_text(encoding='utf8')
    write('dashboard_data/methods.md',methods)
    versions={pkg:importlib.metadata.version(pkg) for pkg in ['pandas','numpy','scikit-learn','scipy','pyarrow','matplotlib','joblib','requests']}
    write('requirements.txt','\n'.join(f'{pkg}=={version}' for pkg,version in versions.items()))
    dump(ROOT/'config/environment.json',{'python':platform.python_version(),'packages':versions})
    manifest={'version':'1.1-exploratory','created_date':'2026-12-13','status':'PARTIALLY READY','core_ready':True,
       'station':{'id':'IDU096749-1','label':'Soekarno–Hatta, Tangerang','latitude':-6.12,'longitude':106.65,'elevation_m':8},
       'timezone':'Asia/Jakarta','train':[2019,2022],'validation':[2023],'test':[2024,2025],
       'budgets':[5,10,20],'default_budget':10,'target':'mean 8 hourly THI values 22–05 > training month P90',
       'replication_status':'Juanda not eligible','data_doi':'https://doi.org/10.25921/jp3d-3v19','files':{}}
    for path in sorted(package.rglob('*')):
        if path.is_file() and path.name!='manifest.json': manifest['files'][str(path.relative_to(package)).replace('\\','/')]=dict(bytes=path.stat().st_size,sha256=hashlib.sha256(path.read_bytes()).hexdigest())
    dump(package/'manifest.json',manifest)
    print(headline,uncertainty,'pairs',pair_scores,flush=True)

if __name__=='__main__': main()
