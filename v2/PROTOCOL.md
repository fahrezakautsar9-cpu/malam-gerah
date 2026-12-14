# Malam Gerah V2 · Awal episode

14 Desember 2026. Protokol lokal untuk eksperimen lanjutan Soekarno–Hatta. Hasil V1 dan diagnosis 2023–2025 sudah diketahui. Seluruh tahun itu menjadi data pengembangan. Batas akhir berasal dari kalender ketersediaan arsip, sebelum memeriksa hasil V2 tahun 2026.

## Sasaran pukul 16.00 WIB

Satu episode dimulai bila THI rata-rata delapan slot malam D melebihi P90 bulan D dan malam D−1 yang lengkap berada di atau di bawah P90 bulannya sendiri. Cukup satu malam sebelumnya. Nilai yang hilang tidak menetapkan awal episode. Definisi THI, mutu T/Td, tanggal malam, slot 22.00–05.00 ±15 menit dan pasangan pengamatan terakhir 15.30–16.00 mengikuti [protokol V1](../docs/RESEARCH_PROTOCOL.md). Ambang V1 berasal dari semua target lengkap 2019–2022 dan tetap sama. Di luar ruangan, satu stasiun, bersifat retrospektif menurut waktu pengamatan.

## Pembandingan

Uji utama mencakup tanggal setelah malam biasa dengan input bersama dan hasil lengkap. Pilih floor(10% × jumlah tanggal tersebut) menurut skor. Ukur jumlah awal episode yang ditemukan, tambahan bersih per 100 pilihan terhadap model logistik V1 B asli, precision dan recall. Urutkan ulang V1 pada himpunan yang sama. Pembanding lain meliputi V1 A, model pohon V1 B, jarak THI kemarin dari ambang dan regresi fitur B yang dilatih ulang khusus tanggal berisiko. Nilai V1 asli dari berkas tersimpan. Pecahkan seri dengan hash tanggal V1.

Laporkan pula jatah 5% dan 20%, AP, Brier, ROC-AUC, kalibrasi, serta simulasi sinyal jika skor melewati P90 skor masukan yang memenuhi syarat pada prediksi maju 2023–2025 tanpa mensyaratkan verifikasi target. Gunakan ambang per model. Bedakan simulasi itu dari ambang asli V1 dan dari pemeringkatan satu periode penuh. Keluarkan keputusan saat target hilang jika masukan tersedia dan tandai belum terverifikasi.

Untuk melihat dampak pada semua malam, laporkan tiga kebijakan pada K yang sama dari seluruh tanggal terverifikasi. Gunakan V1 B asli, alokasi seluruh pilihan ke awal episode dengan V2, dan penggantian urutan terbatas. Pada kebijakan terakhir pertahankan semua tempat V1 B untuk kelanjutan episode dan urutkan ulang hanya tempat bagi kandidat awal episode memakai V2. Hitung awal dan kelanjutan yang tertangkap secara terpisah.

## Pengembangan dan penguncian

Latih dari 2019 hingga tahun sebelum masing-masing validasi 2023, 2024, 2025. Batasi kandidat ke fitur dasar, riwayat dan dinamika temperatur, cuaca lokal, serta observasi sore tambahan Halim jika tersedia. Halim hanya sumber fitur tambahan. Prediksi dari regresi logistik teratur, regresi THI kontinu, pohon berukuran terbatas dan gabungan probabilitas. Imputasi fitur tambahan dengan median latih. Target dan malam sebelumnya wajib lengkap saat melatih. Semua prediktor harus tersedia menurut waktu observasi paling lambat pukul 16.00.

Nilai seleksi adalah rerata tiga tahun dari 0,50 × precision pada jatah 10% + 0,30 × Average Precision + 0,20 × precision pada jatah 20%. Urutan seri dipecahkan berdasarkan AP kemudian nama. Masukkan regresi fitur B yang dilatih ulang sebagai kandidat sederhana. Kalibrasi monoton dari logit prediksi validasi maju dengan regresi logistik. Pelajari transformasi dan batas kelompok tanpa tahun uji. Kunci kandidat, pipeline, ambang, hash data dan hasil seleksi sebelum menilai 1 Januari–30 November 2026. Tahun ini belum lengkap. Model dilatih ulang sampai 2025. Tidak ada pemilihan ulang dari hasil 2026.

Gunakan 2.000 bootstrap blok bergerak kalender berpasangan, panjang utama 14 hari dan sensitivitas 7 serta 28 hari. Pertahankan hari kosong, hitung ulang jatah dan urutan. Interval 95% bersyarat pada model tetap. Ikuti ambang pelaporan V1 bila kejadian atau pilihan kurang dari 50, simpulkan bukti terbatas. Interval yang meliputi nol meninggalkan arah manfaat belum pasti. Hasil V1 dan dashboard V1 dipertahankan terpisah.
