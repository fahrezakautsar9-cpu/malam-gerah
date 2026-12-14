# Kapan model sulit mengenali malam gerah?

14 Desember 2026 · Soekarno–Hatta, Tangerang · Analisis tambahan setelah membaca hasil uji v1.1

**Pertahankan v1 sebagai pembanding penelitian. Belum ada alasan kuat untuk mengganti model atau menggunakannya sebagai sistem peringatan.** Kelemahan yang paling jelas muncul ketika malam sebelumnya belum melewati ambang gerah. Perubahan suhu siang saja belum memberi perbaikan bersih dalam uji awal.

## Apa yang ingin dibuktikan?

Pada dua sore bersuhu serupa, udara dengan titik embun lebih tinggi mungkin memberi petunjuk bahwa malamnya akan lebih gerah. Model A sudah mengetahui suhu pukul 16.00, musim dan panas lembap malam sebelumnya melalui THI. Model B menerima tambahan titik embun pukul 16.00. Manfaat yang dicari ialah tambahan kejadian yang dikenali tanpa memperbanyak jumlah pilihan.

[Rencana awal §5D](../docs/MASTER_PLAN.md) memakai 5 tambahan per 100 pilihan sebagai ukuran manfaat yang patut diperhatikan. Pada 64 pilihan, skor pertama yang melampaui batas itu memerlukan 4 tambahan bersih. Arah manfaat perlu didukung interval 95% yang seluruhnya positif. Menyatakan manfaat minimal 5 per 100 memerlukan batas bawah minimal 5. Angka tersebut merupakan tolok ukur kerja. Rencana awal tidak menjanjikan hasil tertentu.

## Seberapa berguna modelnya sekarang?

Pada 653 tanggal uji yang bisa dinilai, 130 malam melampaui P90 THI bulanan periode latih. Dengan 31 pilihan pada 2024 dan 33 pada 2025, memilih acak di dalam setiap tahun akan mengenai rata-rata 31 × 100/316 + 33 × 30/337 ≈ 12,75 kejadian. Ini nilai harapan matematis.

| Cara mengurutkan | Kejadian dalam 64 pilihan | Proporsi pilihan benar |
|---|---:|---:|
| Jarak THI malam sebelumnya terhadap ambang bulannya | 24 | 37,5% |
| A | 25 | 39,1% |
| B | 25 | 39,1% |

Pilihan A dan B sama pada 43 tanggal. Masing-masing memiliki 21 pilihan unik, dengan 9 kejadian pada setiap kelompok unik. Selisih B−A sebesar 0 per 100 pilihan, dengan interval bootstrap 95% dari −11,11 hingga +9,38. Rentang itu masih memuat kemungkinan manfaat dan kerugian yang cukup besar. Angka 25 vs 24 terhadap aturan kemarin adalah perbandingan deskriptif.

Kapasitas membatasi jumlah kejadian yang bisa ditangkap. Bahkan dengan urutan sempurna, jatah tahunan hanya memungkinkan 31 dari 100 kejadian pada 2024 dan 30 dari 30 pada 2025. Batas maksimum gabungan adalah **61 dari 130 atau 46,9%**. A dan B masing-masing mencapai 19,2%. Ketika jatah naik menjadi 20%, A menemukan 52 dan B menemukan 50 dari 130 kejadian dengan 130 pilihan per model. Tambahan kapasitas memiliki biaya alarm keliru.

Simulasi harian memakai ambang validasi tetap, sehingga jumlah sinyal bisa berbeda. A menemukan 24 kejadian dari 42 sinyal terverifikasi. B menemukan 33 dari 63 sinyal. Tambahan 21 sinyal menghasilkan 9 temuan dan 12 alarm keliru. Kelayakannya bergantung pada konsekuensi kedua jenis kesalahan.

## Letak kesalahan

Kelompok berikut dihitung setelah melihat uji utama. Setiap malam sebelumnya dinilai terhadap P90 **bulannya sendiri**, termasuk pada pergantian bulan.

| Kondisi sebelum kejadian gerah | Jumlah kejadian | Ditemukan A | Ditemukan B | Dilewatkan keduanya |
|---|---:|---:|---:|---:|
| Malam sebelumnya belum melewati P90 | 77 | 5 (6,5%) | 7 (9,1%) | 67 |
| Malam sebelumnya juga melewati P90 | 53 | 20 (37,7%) | 18 (34,0%) | 29 |

B memperoleh dua temuan bersih pada kelompok pertama dan kehilangan dua pada kelompok kedua. Perbedaan deskriptif ini membentuk hipotesis baru tentang awal episode. Perbandingan tersebut belum membuktikan mekanisme cuaca tertentu.

| Tahun | Kejadian aktual | Rata-rata prediksi B | Pilihan B yang benar | Sinyal harian B yang benar |
|---|---:|---:|---:|---:|
| 2024 | 100/316 (31,6%) | 20,0% | 20/31 | 31/48 |
| 2025 | 30/337 (8,9%) | 12,5% | 5/33 | 2/15 |

Pada 2024 model B meremehkan frekuensi kejadian secara rata-rata. Pada 2025 arahnya terbalik. Kalibrasi perlu diperiksa per musim dan tahun sebelum menampilkan persentase sebagai peluang aktual. Koreksi skor yang mempertahankan urutan secara ketat tidak akan memperbaiki jumlah temuan pada jatah tetap.

### Pemeriksaan perubahan laporan

Proporsi pengamatan malam valid dengan jenis laporan FM12 naik dari 36,2% pada 2023 ke 55,3% pada 2024 dan 95,8% pada 2025. Pergeseran terlihat mulai September 2024. Untuk memeriksa kepekaan hasil, ambil tiga jam yang konsisten memakai FM12 sejak awal periode, yaitu pukul 22.00, 01.00 dan 04.00. Hitung kembali P90 tiap bulan dari malam dengan ketiga jam itu lengkap pada 2019–2022. Bandingkan definisi pada tanggal yang juga lolos uji utama.

| Tahun | Tanggal bersama | Delapan jam asli | Tiga jam FM12 |
|---|---:|---:|---:|
| 2024 | 286 | 95 (33,2%) | 91 (31,8%) |
| 2025 | 307 | 29 (9,4%) | 36 (11,7%) |

Perbedaan antartahun tetap terlihat. Pemeriksaan ini mengubah jam, definisi target dan sampel sekaligus. Pengaruh jenis laporan, perubahan instrumen, dan variasi cuaca belum bisa dipisahkan. Hasil tiga jam hanya dipakai untuk diagnosis data.

## Percobaan terbatas pada validasi 2023

Dua pasang kandidat dilatih pada 1.328 malam tahun 2019–2022 dengan regresi logistik, regularisasi L2 yang sama, dan standardisasi berbasis data latih. Skor model asli dihitung dari model tersimpan dan dicocokkan dengan metrik validasi v1. Semua model dinilai pada 295 tanggal yang sama di 2023 dengan 69 kejadian dan 29 pilihan. Setiap B menerima titik embun sore sebagai tambahan terhadap A.

1. **Perubahan suhu** menambahkan suhu pukul 16.00 dikurangi suhu pukul 12.00 dan 14.00 secara terpisah. Selisih yang hilang pada data latih memakai median latih masing-masing. Semua 295 tanggal validasi memiliki kedua selisih lengkap.
2. **Perubahan suhu dan acuan bulanan** juga menyatakan suhu dan titik embun pukul 16.00 sebagai selisih dari rata-rata bulan kalender pada sampel latih. THI malam sebelumnya diukur relatif terhadap P90 bulan kalender tempat malam tersebut dimulai.

| Model | Benar dari 29 pilihan | Awal episode dari 35 | Average Precision | Brier, lebih kecil lebih baik |
|---|---:|---:|---:|---:|
| A asli | 16 | 3 | 0,4760 | 0,1554 |
| A + perubahan suhu | 16 | 3 | 0,4770 | 0,1536 |
| A + perubahan suhu dan acuan bulanan | 16 | 3 | 0,4783 | 0,1521 |
| B asli | 15 | 5 | 0,4785 | 0,1534 |
| B + perubahan suhu | 15 | 5 | 0,4837 | 0,1510 |
| B + perubahan suhu dan acuan bulanan | 14 | 6 | 0,4869 | 0,1505 |

Seluruh interval selisih temuan per 100 pilihan terhadap versi asli masing-masing mencakup nol. Interval memakai 2.000 pengambilan ulang berpasangan dalam blok 14 hari kalender, dengan urutan dan jatah dihitung ulang serta model tetap. Nilai lengkap ada di [tabel percobaan](tables/diagnosis/pilot_2023.csv). Hanya ada 29 pilihan, di bawah patokan 50 dalam rencana awal. Bukti terbatas.

Kandidat dirancang setelah hasil 2024–2025 diketahui. Penilaian 2023 adalah pemeriksaan pengembangan. Data 2023 pernah dipakai untuk validasi awal. Kandidat ini belum diuji pada tahun baru yang independen. Hasil resmi, model tersimpan dan paket dashboard tetap memakai v1.

## Prioritas eksperimen berikutnya

Uji kemampuan mengenali **malam gerah pertama setelah malam biasa**. Pertahankan perbandingan utama pada seluruh tanggal dengan jatah yang sama agar peningkatan pada satu kelompok tidak menyembunyikan kerugian pada kelompok lain. Bandingkan selalu dengan aturan malam sebelumnya.

Periksa cakupan, waktu observasi dan mutu angin, tutupan awan serta hujan yang telah tercatat sebelum pukul 16.00. Tambahkan kelompok variabel secara bertahap bila datanya layak. Pisahkan perubahan model dari perubahan jumlah sinyal. Bekukan kandidat dan aturan evaluasi sebelum membuka hasil pada periode baru yang lengkap. Pemilihan ulang berdasarkan angka 2024–2025 akan membuat klaim perbaikan terlalu optimistis.

### Reproduksi

Dari folder proyek, jalankan `python src/diagnose_models.py` dengan versi dependensi proyek. Hasil ada di [tables/diagnosis](tables/diagnosis). [Data per kejadian](tables/diagnosis/v1_events.csv) dan [ringkasan per tahun](tables/diagnosis/v1_by_year.csv) menelusuri kesalahan model asli. [Komposisi laporan](tables/diagnosis/night_report_types.csv) dan [pemeriksaan tiga jam](tables/diagnosis/report_sensitivity.csv) mendokumentasikan audit tambahan. [Skor 2023](tables/diagnosis/pilot_2023_scores.csv) memungkinkan penghitungan ulang peringkat kandidat.
