# Progres Malam Gerah

## 14 Desember 2026 · V2

Selesai melatih dan membandingkan 27 kandidat untuk awal episode. V1 tetap utuh. Model Ridge cuaca lokal terpilih melalui validasi maju. Uji 2026 dengan aturan mutu V1 memiliki satu kejadian karena pergantian sumber. Analisis tambahan 413 menunjukkan 12 dari 18 pilihan benar untuk kedua model, serta 20 vs 14 awal episode pada simulasi harian dengan 12 vs 8 alarm keliru. Seluruh 28 pemeriksaan lulus. Lihat [hasil V2](v2/RESULTS.md), [panduan](v2/README.md) dan [paket data V2](v2/dashboard_data/manifest.json). Hasil masih terbatas untuk penggunaan operasional.

## 13 Desember 2026 · V1

13 Desember 2026. Instruksi pelaksanaan diterima dari lampiran pengguna.

- Folder proyek dibuat dan master plan disalin ke docs/MASTER_PLAN.md.
- NOAA GHCNh versi dokumentasi 1.1.0 diakses melalui mirror S3 resmi. Endpoint unduhan NCEI beberapa kali menggantung. Metadata dan data mentah tersimpan.
- Sampel 2024–2025 diperiksa untuk sebelas ID kandidat. Seri 2013–2026 diunduh untuk Soekarno–Hatta, Halim dan Juanda. Tahun 2026 hanya untuk penyangga, bukan analisis tahun lengkap.
- Audit dibangun melalui src/prepare.py. Seluruh observasi disimpan beserta sumber dan bendera mutu. Tidak ada pengisian target hilang.
- Keputusan sebelum pemodelan di config/protocol.json. Gunakan jalur eksploratif 2019–2025, latih 2019–2022, validasi 2023, uji 2024–2025.
- Metadata koordinat per kandidat konsisten dalam arsip. Riwayat perpindahan alat dan perubahan lingkungan belum dapat dipastikan dari arsip ini.
- Juanda dan Halim gagal syarat replikasi. Hasil cakupan tetap disertakan.
- Checkpoint awal di atas telah diselesaikan. Status akhir: **PARTIALLY READY — paket inti siap, replikasi geografis tidak memenuhi syarat.**

## Penyelesaian analisis

- Pengolahan kalender WIB, delapan slot malam, mutu pasangan T/Td, target dan fitur riwayat, kehilangan data, distribusi dan siklus jam selesai. Tidak mengisi target hilang. Artefak: src/prepare.py, data/processed, reports/EDA_REPORT.md.
- Latih 2019–2022 memakai 1.328 sampel, validasi 2023 mempunyai 325 input bersama, dan uji 2024–2025 mempunyai 653 malam terverifikasi. Model A/B, baseline, pohon, sensitivitas, waktu keputusan dan 54 pasangan telah dihitung. Artefak: models, reports/tables.
- Kedua model menangkap 25 kejadian dari 64 pilihan, dengan tambahan 9 dan kehilangan 9. Delta 0; interval 95% −11,11 sampai +9,38. Semua interval sensitivitas mencakup nol. Simulasi harian menambah 9 kejadian dan 12 alarm keliru. Kontribusi diposisikan sebagai benchmark transparan, bukan temuan pertama dunia.
- Review independen tidak menemukan masalah kritis. Batas kalibrasi diekspor dan perubahan konfigurasi yang tidak didukung kini ditolak. Enam pemeriksaan logika dan 30 pemeriksaan integritas lulus. Lihat reports/RESEARCH_AUDIT.md.
- Paket JSON/CSV, data per jam, checksum, sembilan grafik ilmiah PNG/SVG, laporan, notebook pembaca hasil dan pemetaan UX tersedia. Notebook belum dieksekusi; skrip analisis dan publikasi telah dijalankan. Lihat dashboard_data dan ANTIGRAVITY_HANDOFF.md.

## Tahap berikutnya

Antigravity dapat membangun UI memakai paket inti dan aturan UX dalam handoff. Replikasi Juanda, pemeriksaan opsional ERA5 dan validasi prospektif belum tersedia; alasan metodologis dicatat. Tidak ada UI atau deployment yang dilakukan. Jawaban setiap pertanyaan penelitian ada di reports/RESEARCH_ANSWERS.md.
