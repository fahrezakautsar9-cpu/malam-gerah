# Audit kualitas

549,106 baris sumber GHCNh dalam file kandidat yang tersimpan. Metadata, data mentah, log unduhan dan checksum dipertahankan. Unit T/Td adalah °C dan waktu UTC dikonversi ke WIB. Dua sampel ISD 2024 hanya untuk pemeriksaan akses dan tidak digabungkan ke dataset analitis.

| year | calendar | complete | target_complete | thi_mean |
| --- | --- | --- | --- | --- |
| 2019 | 365 | 329 | 347 | 24.943 |
| 2020 | 366 | 345 | 355 | 25.1017 |
| 2021 | 365 | 334 | 348 | 25.0417 |
| 2022 | 365 | 320 | 338 | 25.0712 |
| 2023 | 365 | 295 | 325 | 25.4332 |
| 2024 | 366 | 316 | 339 | 25.5103 |
| 2025 | 365 | 337 | 349 | 24.9319 |

Bendera good 1 diterima untuk sumber NOAA 223. Kode calculated 4, unknown, suspect, error dan lowercase failure dikeluarkan. Daftar bendera semua sumber ada di tables/quality_*.csv. Data T dan Td harus berasal dari ID sumber dan tipe laporan yang sama. Seluruh tanggal kalender dipertahankan, sehingga kehilangan data tidak bergeser menjadi hari sebelumnya.

Sumber koordinat konstan pada tiga kandidat utama. Ini belum memverifikasi riwayat pemindahan instrumen. Tabel metadata mencantumkan lokasi dan rentang tahun. Ekspor coverage meliputi jumlah tahap target lengkap, target longgar dan pasangan lengkap. Kolom reason serta masukan kosong memungkinkan rekonstruksi alasan tanggal dikeluarkan.
