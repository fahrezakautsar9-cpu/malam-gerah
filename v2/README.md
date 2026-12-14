# Malam Gerah V2 · Soekarno–Hatta

[Hasil dan interpretasi](RESULTS.md) · [Protokol awal](PROTOCOL.md) · [Perubahan pelaporan](SOURCE_CHANGE.md) · [Kontrak data](DATA.md)

V2 merupakan model penelitian untuk awal episode. Berkas V1 asli, bobot model, ambang dan data dashboard lama berada di direktori induk. Paket V2 disimpan terpisah di [dashboard_data](dashboard_data/manifest.json). Jalur utama menggunakan aturan mutu V1 dan hanya memiliki satu awal episode terverifikasi. Jalur tambahan di sensitivity_413 memiliki 40 kejadian. Pertahankan kedua label saat menyajikan hasil.

## Meninjau keputusan historis

Gunakan Python 3.13.2 dengan paket dalam [requirements.txt](../requirements.txt) dan threadpoolctl 3.8.0. Jalankan dari folder malam-gerah. Dua contoh di bawah menjalankan ulang keputusan dengan pengamatan setelah pukul 16.00 dikeluarkan sebelum pembuatan fitur. Skrip membaca arsip lokal 1 Januari sampai 30 November 2026. Ia tidak mengambil prakiraan langsung.

```powershell
python v2/predict.py 2026-02-21
python v2/predict.py 2026-10-01 --policy sensitivity_413
python v2/verify.py
```

Status scored memuat dua skor, ambang masing-masing, keputusan, prediksi THI, fitur yang menggunakan median dan lima kontribusi terbesar terhadap estimasi THI. Status missing_weather_or_previous_night berarti masukan wajib tidak lengkap. Status previous_night_already_hot berarti episode sudah berlangsung.

## Artefak yang dapat ditelusuri

- [Model](artifacts/onset.joblib) menyimpan pipeline Ridge, pembanding yang dilatih ulang, skala residu, parameter kalibrasi, ambang dan batas kelompok. [Lock](artifacts/lock.json) merekam versi lingkungan dan SHA-256 model, input, logika fitur, tahap pemilihan, serta prediksi maju. Kode evaluasi dan analisis sensitivitas berada di luar cakupan hash pelatihan ini.
- [Hasil kandidat](development/leaderboard.csv) dan [rincian per tahun](development/folds.csv) berasal dari prediksi maju pada 2023–2025. V2_raw di development.csv adalah kandidat terpilih sebelum kalibrasi. Brier pada tabel kandidat adalah nilai sebelum kalibrasi.
- [Pemeriksaan seleksi](results/prior_selection.csv) menggunakan kandidat terbaik dari tahun sebelumnya saja. [Alokasi](dashboard_data/allocation.csv) memperlihatkan berapa banyak perbaikan berasal dari mengarahkan semua pilihan ke calon awal episode.
- [Cakupan fitur tambahan](results/sensitivity_availability.csv), [perubahan kasus](results/changed_choices_413.csv) dan [komposisi laporan](results/source_audit.csv) melengkapi keluaran utama.

## Cara mereproduksi

Pertahankan struktur folder relatif V1 dan V2. Verifikasi hash masukan mentah dalam artifacts/lock.json jika menyalin proyek. Arsip NOAA dapat berubah sewaktu-waktu. Untuk menilai kembali model terkunci, jalankan rangkaian berikut dari direktori induk V2.

```powershell
python v2/evaluate.py
python v2/source_change.py
python v2/diagnostics.py
python v2/publish.py
python v2/verify.py
```

Untuk reproduksi pelatihan dari awal, gunakan salinan proyek dengan sumber Python, dokumen, arsip dan pembanding V1 yang sama. Buat folder v2/artifacts dan v2/development kosong di salinan itu. Sertakan v2/results/ghcnh-source-list.pdf sebagai dokumen sumber. Jalankan `python v2/training.py` sebelum urutan evaluasi di atas. Skrip pelatihan melindungi model terkunci dari penimpaan. Bandingkan metrik dan prediksi, karena waktu penguncian akan berbeda. Skrip tidak menulis berkas di luar v2.

Ridge mempelajari rerata THI aktual. Untuk menghasilkan skor awal, hitung Φ((prediksi THI − P90 bulanan) / simpangan baku residu latih). Kalibrasi logistik mengubah logit skor awal memakai prediksi maju. Pendekatan distribusi normal hanyalah asumsi kerja. Cek kurva kalibrasi melalui kelompok dalam JSON sebelum menginterpretasikan probabilitas. Fitur opsional yang hilang memakai median latih. Tidak ada pengisian target, THI malam sebelumnya atau pasangan suhu sore wajib.

## Sumber

[NOAA GHCNh](https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly) melalui arsip yang sudah tersimpan pada V1, DOI [10.25921/jp3d-3v19](https://doi.org/10.25921/jp3d-3v19). Rincian mutu dan alasan memisahkan jalur 413 ada dalam SOURCE_CHANGE.md. Tidak ada perubahan UI atau deployment.
