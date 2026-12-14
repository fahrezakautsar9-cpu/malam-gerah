# Malam Gerah

Studi eksploratif apakah titik embun sore menambah kemampuan mengenali malam dengan panas lembap tinggi di sekitar Soekarno–Hatta. Analisis lengkap di reports/FINAL_RESEARCH_REPORT.md. Ringkasan singkat di reports/EXECUTIVE_SUMMARY.md. Paket hasil untuk dashboard di dashboard_data dan ANTIGRAVITY_HANDOFF.md.

Status PARTIALLY READY. Paket inti siap, replikasi Surabaya gagal kelayakan data. Tidak ada frontend dalam proyek ini.

Jawaban setiap pertanyaan penelitian ada di reports/RESEARCH_ANSWERS.md. Hasil pemeriksaan dan batas kesiapan tercatat dalam reports/RESEARCH_AUDIT.md.

## Reproduksi

Gunakan Python dengan versi paket di requirements.txt. Environment aktual dicatat di config/environment.json. Dari direktori proyek jalankan secara berurutan setelah dependensi terpasang.

```powershell
python src/acquire.py --full IDU096749-1 IDI0000WIHH IDI0000WARR
python src/prepare.py
python src/verify_logic.py
python src/analyze.py
python src/publish_results.py
python src/verify_research.py
```

Raw data lokal dipakai ulang bila sudah tersedia. Metadata dan dokumentasi ada di data/raw. Pengunduhan baru bisa menghasilkan revisi NOAA yang berbeda dari snapshot penelitian. Periksa checksum dan jangan menyatakan hasil identik bila input berubah. Pembaruan analisis harus memakai versi protokol baru. src/protocol_settings.py menolak perubahan parameter komputasi yang tidak sesuai spesifikasi beku; revisi implementasi dan pemeriksaannya diperlukan untuk protokol baru.

Notebook notebooks/01_research_review.ipynb merupakan pembaca ulang hasil yang disiapkan. Pipeline perhitungan berada di src. Metadata pencarian literatur dapat diperbarui dengan src/research_sources.py, tetapi sumber artikel perlu diverifikasi manual terhadap judul/DOI yang cocok.

Data NOAA GHCNh diakses melalui mirror resmi https://registry.opendata.aws/noaa-ghcnh/ dan dikutip dengan DOI https://doi.org/10.25921/jp3d-3v19. Kebijakan atribusi NOAA berlaku. Naskah pihak ketiga tidak disalin ke paket dashboard. Tidak ada lisensi tambahan atas artikel yang diasumsikan.
