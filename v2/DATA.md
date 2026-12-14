# Kontrak data dan penggunaan oleh Antigravity

Paket ini berisi prediksi historis V2 untuk penelitian. Data V1 lama tetap tersedia di paket versi sebelumnya. Gunakan manifest.json untuk integritas. Uji primer berstatus bukti terbatas dengan satu kejadian. Folder sensitivity_413 berisi analisis tambahan yang mencakup juga tanggal dalam uji primer. Jangan menggabungkan atau menjumlahkan kedua populasi.

## Berkas

| Berkas | Isi |
|---|---|
| summary.json | Cakupan kalender, eligible setelah malam biasa, hitungan harian, fixed untuk 5/10/20%, metrik, kalibrasi, interval dan tiga strategi alokasi |
| nights.csv | Seluruh 334 tanggal sore tahun 2026 sampai akhir November. Kunci night_id atau date. Kolom kosong berarti tidak tersedia |
| hourly.csv | Slot malam dengan pengamatan yang diterima. Hubungkan night ke date. Slot yang hilang tidak diisi |
| coverage.csv | Cakupan per bulan dan jumlah sinyal |
| sensitivity_413/ | Empat berkas di atas dengan kebijakan sumber tambahan. Gunakan label analisis sensitivitas |
| development.csv | Validasi maju 2023–2025 sebelum kalibrasi, dipakai untuk pemilihan kandidat |
| allocation.csv | Diagnostik penggunaan jumlah pilihan V1 seluruh malam untuk calon awal episode. Tahun 2026 memakai jalur tambahan |

## Arti kolom

- date mengikuti tanggal keputusan sore WIB. time_16 merekam pengamatan terakhir T/Td antara 15.30 dan 16.00. Suhu dan titik embun dalam °C. THI berupa poin indeks. previous dan prev_threshold menggunakan tanggal D−1, target dan threshold memakai D.
- inputs berarti fitur dasar lengkap. risk berarti masukan lengkap dan malam sebelumnya tidak melewati ambangnya. verified berarti risk dengan target lengkap. hot menunjukkan status semua malam yang lengkap. onset hanya terdefinisi saat verified. Awal episode tidak boleh dihitung dari baris sebelumnya setelah penyaringan.
- V1_A, V1_B dan V1_tree_B memakai model V1 asli. refit_B memakai fitur B dan dilatih kembali khusus tanggal berisiko. V2_raw adalah skor dari prediksi THI. V2 adalah skor sesudah kalibrasi. persistence adalah jarak THI kemarin dari ambang dalam poin. Skor probabilitas disimpan pada skala 0–1. Tampilkan sebagai skor historis, mengingat keterbatasan kalibrasi.
- signal_* menggunakan ambang validasi maju masing-masing model pada risk, termasuk tanggal tanpa hasil malam. daily.selections hanya menghitung sinyal yang bisa diverifikasi. total dan unverified menyertakan informasi tambahan. V1_B_original_threshold menyimpan simulasi pembanding dengan ambang V1 lama pada tanggal terverifikasi.
- pick_*_5, pick_*_10, pick_*_20 adalah pilihan retrospektif pada verified. all_pick_* memakai semua tanggal dengan input dan target lengkap. hybrid mempertahankan jatah V1 B bagi lanjutan episode. Jangan menghitung ulang peringkat dari filter bulan.
- fixed berisi tambahan dan kehilangan V2 terhadap V1 B. delta dinyatakan per 100 pilihan. uncertainty memuat kuantil 2,5% dan 97,5% dari perbedaan V2 dikurangi pembanding. daily_fp_per100 dan daily_fn_per100 dihitung per 100 malam terverifikasi. brier_change negatif berarti kesalahan probabilitas V2 lebih kecil. valid_by_metric mencatat ulangan dengan penyebut positif.
- calibration memakai interval (lower, upper] dengan batas luar kosong berarti tak hingga. Batas berasal dari kuantil skor pengembangan. Data malam target yang belum lengkap tidak pernah menjadi label negatif.

## Urutan pembacaan

Mulai dari jumlah malam terverifikasi, jumlah awal episode dan batas data. Bandingkan jumlah temuan dengan jumlah pilihan yang sama, lalu perlihatkan perubahan alarm keliru saat memakai ambang harian. Tampilkan label sumber dan periode pada setiap hasil. Tampilkan kedua sisi perubahan tanggal. Tanggal dengan malam sebelumnya sudah gerah berada di luar sasaran V2. Hasil tidak menyatakan pengalaman tidur atau kondisi dalam rumah.
