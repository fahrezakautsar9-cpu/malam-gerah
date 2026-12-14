# Malam Gerah V2 · Awal episode

14 Desember 2026. Protokol lokal untuk eksperimen lanjutan Soekarno–Hatta. Hasil V1 dan diagnosis 2023–2025 sudah diketahui. Seluruh tahun itu menjadi data pengembangan. Batas akhir berasal dari kalender ketersediaan arsip, sebelum memeriksa hasil V2 tahun 2026.

## Sasaran pukul 16.00 WIB

Satu episode dimulai bila THI rata-rata delapan slot malam D melebihi P90 bulan D dan malam D−1 yang lengkap berada di atau di bawah P90 bulannya sendiri. Cukup satu malam sebelumnya. Nilai yang hilang tidak menetapkan awal episode. Definisi THI, mutu T/Td, tanggal malam, slot 22.00–05.00 ±15 menit dan pasangan pengamatan terakhir 15.30–16.00 mengikuti protokol V1. Ambang V1 berasal dari semua target lengkap 2019–2022 dan tetap sama. Di luar ruangan, satu stasiun, bersifat retrospektif menurut waktu pengamatan.

## Pembandingan

Uji utama mencakup tanggal setelah malam biasa dengan input bersama dan hasil lengkap. Pilih floor(10% × jumlah tanggal tersebut) menurut skor. Ukur jumlah awal episode yang ditemukan, tambahan bersih per 100 pilihan terhadap model logistik V1 B asli, precision dan recall. Urutkan ulang V1 pada himpunan yang sama. Pembanding lain meliputi V1 A, model pohon V1 B, jarak THI kemarin dari ambang dan regresi fitur B yang dilatih ulang khusus tanggal berisiko. Nilai V1 asli dari berkas tersimpan. Pecahkan seri dengan hash tanggal V1.

Laporkan pula jatah 5% dan 20%, AP, Brier, ROC-AUC, kalibrasi, serta simulasi sinyal jika skor melewati P90 skor masukan yang memenuhi syarat pada prediksi maju 2023–2025 tanpa mensyaratkan verifikasi target. Gunakan ambang per model. Bedakan simulasi itu dari ambang asli V1 dan dari pemeringkatan satu periode penuh. Keluarkan keputusan saat target hilang jika masukan tersedia dan tandai belum terverifikasi.

Untuk melihat dampak pada semua malam, laporkan tiga kebijakan pada K yang sama dari seluruh tanggal terverifikasi. Gunakan V1 B asli, alokasi seluruh pilihan ke awal episode dengan V2, dan penggantian urutan terbatas. Pada kebijakan terakhir pertahankan semua tempat V1 B untuk kelanjutan episode dan urutkan ulang hanya tempat bagi kandidat awal episode memakai V2. Hitung awal dan kelanjutan yang tertangkap secara terpisah.

## Pengembangan dan penguncian

Latih dari 2019 hingga tahun sebelum masing-masing validasi 2023, 2024, 2025. Batasi kandidat ke fitur dasar, riwayat dan dinamika temperatur, cuaca lokal, serta observasi sore tambahan Halim jika tersedia. Halim hanya sumber fitur tambahan. Prediksi dari regresi logistik teratur, regresi THI kontinu, pohon berukuran terbatas dan gabungan probabilitas. Imputasi fitur tambahan dengan median latih. Target dan malam sebelumnya wajib lengkap saat melatih. Semua prediktor harus tersedia menurut waktu observasi paling lambat pukul 16.00.

Nilai seleksi adalah rerata tiga tahun dari 0,50 × precision pada jatah 10% + 0,30 × Average Precision + 0,20 × precision pada jatah 20%. Urutan seri dipecahkan berdasarkan AP kemudian nama. Masukkan regresi fitur B yang dilatih ulang sebagai kandidat sederhana. Kalibrasi monoton dari logit prediksi validasi maju dengan regresi logistik. Pelajari transformasi dan batas kelompok tanpa tahun uji. Kunci kandidat, pipeline, ambang, hash data dan hasil seleksi sebelum menilai 1 Januari–30 November 2026. Tahun ini belum lengkap. Model dilatih ulang sampai 2025. Tidak ada pemilihan ulang dari hasil 2026.

Gunakan 2.000 bootstrap blok bergerak kalender berpasangan, panjang utama 14 hari dan sensitivitas 7 serta 28 hari. Pertahankan hari kosong, hitung ulang jatah dan urutan. Interval 95% bersyarat pada model tetap. Ikuti ambang pelaporan V1 bila kejadian atau pilihan kurang dari 50, simpulkan bukti terbatas. Interval yang meliputi nol meninggalkan arah manfaat belum pasti. Hasil V1 dan dashboard V1 dipertahankan terpisah.

# Uji sensitivitas atas perubahan sumber 2026

Catatan 14 Desember 2026. Aturan mutu V1 yang mewajibkan bendera baik eksplisit menghasilkan 60 malam terverifikasi dan satu awal episode pada Januari–November 2026. Sesudah mengetahui keterbatasan ini, sebelum menghitung hasil model pada sumber baru, kami tetapkan pemeriksaan tambahan berikut.

Di berkas GHCNh stasiun IDU096749-1, sumber 413 mulai tercatat pada 27 Maret 2026 pukul 08.00 WIB. Daftar sumber NOAA mengidentifikasi 413 sebagai laporan METAR FM15/FM16 yang didekode NOAA/NCEI. Dokumentasi GHCNh halaman 12–13 membedakan kode kegagalan pemeriksaan gabungan dari kode lama yang bergantung pada sumber. Tabel itu tidak memberi kode lama 1 untuk sumber 413. Kolom mutu kosong tidak membuktikan bahwa semua pemeriksaan telah dilakukan.

Pertahankan aturan V1. Khusus jalur sensitivitas, terima juga pengamatan sumber 413 dengan bendera kosong, ID ICAO-WIII, tipe FM15 atau FM16, nilai tersedia, tanpa bendera gagal. Tambahkan batas kewajaran longgar untuk T, Td, angin dan jarak pandang. Pertahankan persyaratan T/Td sepasang, Td ≤ T, jam lengkap dan kalender yang sama. Batasi ke lokasi dan elevasi tetap. Jangan tambahkan sumber 412 atau 999. Tekanan serta jarak pandang yang tidak tersedia mengikuti imputasi median data latih yang dibekukan. Hitung seluruh periode Januari–November pada jalur ini secara terpisah. Hipotesis, target, model, koefisien, ambang, pembanding dan jatah pilihan sama dengan jalur ketat. Tidak memilih lagi kandidat atau mengoptimalkan ambang.

Perbedaan sumber, pembulatan T/Td dan cakupan prediktor membatasi perbandingan. Hasil sensitivitas bersifat tambahan setelah melihat masalah cakupan. Tidak boleh menggantikan hasil utama.

Rujukan arsip [NOAA GHCNh](https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly), [daftar sumber](https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/doc/ghcnh-source-list.pdf) dan [dokumentasi](https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/doc/ghcnh_DOCUMENTATION.pdf).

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
