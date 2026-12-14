# Malam Gerah V2
## Bisakah kita mengenali malam gerah pertama pada pukul 16.00?

**V2 memberi perkiraan risiko yang lebih baik pada analisis tambahan 2026. Pada jatah 10% jumlah kejadian yang ditemukan tetap sama.** Simulasi harian menemukan enam awal episode tambahan dengan empat alarm keliru tambahan. V1 B tetap menjadi pembanding utama. Bukti belum cukup untuk menetapkan pemenang operasional.

Penelitian di Soekarno–Hatta, Tangerang, menggunakan THI luar ruang pukul 22.00–05.00. Satu malam disebut gerah bila rata-rata delapan slot melampaui persentil ke-90 (P90) bulan itu dalam data 2019–2022. Satu malam sebelumnya di atau di bawah P90 bulannya sendiri cukup untuk menandai peristiwa berikutnya sebagai **awal episode**. Prediksi tidak diberikan jika malam sebelumnya tidak lengkap, data dasar sore hilang, atau episode sudah berlangsung. Penelitian tidak mengukur pengalaman tidur maupun kesehatan.

## 1. Hasil uji 2026 dan kendala sumber

Periode uji mencakup 334 tanggal dari 1 Januari sampai 30 November. Kami memilih sebelas bulan penuh karena arsip Desember belum lengkap. Model, fitur, kalibrasi dan ambang dikunci sebelum menilai periode ini. Sumber laporan suhu beralih pada 27 Maret pukul 08.00 WIB. Sejak itu banyak laporan menggunakan kode 413 dan kolom mutu kosong. [Daftar sumber NOAA](results/ghcnh-source-list.pdf) dan [audit per bulan](results/source_audit.csv) mendokumentasikan perubahan tersebut.

| Cakupan | Aturan V1 yang dikunci | Analisis tambahan dengan 413 |
|---|---:|---:|
| Tanggal dengan input dasar | 73 | 305 |
| Setelah malam biasa, input lengkap | 72 | 196 |
| Dapat diverifikasi | 60 | 180 |
| Awal episode aktual | 1 | 40 |
| Jatah 10% | 6 | 18 |
| Ditemukan V1 B / V2 | 0 / 1 | 12 / 12 |

**Uji utama memiliki satu kejadian.** Awal episode 21 Februari masuk enam peringkat teratas V2, tetapi skor kedua model di bawah ambang sinyal harian. Tidak ada sinyal harian dari keduanya. Sampel ini tidak mendukung kesimpulan umum. Dari 2.000 pengambilan ulang blok kalender 14 hari, 1.997 memiliki jatah utama positif. Interval selisih per 100 pilihan adalah 0 hingga +50 dan sangat dipengaruhi satu kasus.

[Analisis tambahan](SOURCE_CHANGE.md) menerima juga laporan 413 dengan pemeriksaan terpisah, tanpa penggantian model atau ambang. Keputusan ini diambil setelah mengetahui cakupan uji utama. Kolom mutu kosong menyisakan ketidakpastian tentang pemeriksaan data. Perubahan pembulatan suhu, tekanan dan jarak pandang yang hilang sejak April serta pergeseran sumber membatasi interpretasi. Tekanan dan jarak pandang yang hilang memakai median latih. Kedua jalur memuat tanggal yang beririsan sehingga hitungannya tidak dapat dijumlahkan.

![Perbandingan pilihan tetap dan sinyal sore dalam analisis tambahan](results/comparison.png)

## 2. Apa yang membaik pada 180 malam?

| Ukuran evaluasi | V1 B asli | Fitur B dilatih ulang khusus awal episode | V2 |
|---|---:|---:|---:|
| Average Precision | 0,644 | 0,638 | **0,691** |
| ROC-AUC | 0,864 | 0,866 | **0,905** |
| Brier, lebih kecil lebih baik | 0,1373 | 0,1312 | **0,1115** |
| Temuan pada 9 pilihan | 6 | 7 | 7 |
| Temuan pada 18 pilihan | 12 | 12 | 12 |
| Temuan pada 36 pilihan | 23 | 24 | 23 |

V2 mengurangi Brier sekitar 18,8% dibanding V1 B. Perbedaan Brier V2 dikurangi V1 B adalah −0,0258 dengan interval bootstrap 95% dari −0,0419 sampai −0,0094. Rata-rata prediksi V2 sebesar 17,8% masih di bawah frekuensi aktual 22,2%. V1 B memperkirakan 13,1%. Perbaikan kesalahan probabilitas tidak menjamin ketepatan untuk tanggal tertentu.

Pada jatah 10%, masing-masing menemukan 12 dari 40 kejadian. Precision 66,7% dan recall 30%. V2 menangkap 3 yang dilewatkan V1 B dan kehilangan 3 yang tertangkap V1 B. Selisih bersih 0 per 100 pilihan, interval 95% −20,0 hingga +27,8. Interval blok 7 dan 28 hari juga meliputi nol. Dengan 18 pilihan dan 40 kejadian, bukti terbatas menurut kriteria V1.

Pada [pemeriksaan April–November](results/april_november.json) setelah pergantian sumber, 117 malam memuat 39 kejadian. V1 B menemukan 8 dari 11 pilihan dan V2 menemukan 9. Brier masing-masing 0,2014 dan 0,1633. Ini pemeriksaan deskriptif pada sebagian tanggal yang sama.

## 3. Jika keputusan dibuat setiap sore

Sinyal diberikan bila skor melewati P90 dari skor validasi maju pada tanggal setelah malam biasa. Agar sesuai dengan tujuan V2, aturan ini juga diterapkan pada skor model V1 B asli. Ambang masing-masing 0,28085 dan 0,40056. Ambang asli studi V1 disimpan terpisah. Peringkat tahunan membutuhkan skor sepanjang periode, sehingga tidak digunakan untuk keputusan harian.

| Sinyal sore pada analisis tambahan | V1 B | V2 |
|---|---:|---:|
| Sinyal yang dapat diverifikasi | 22 | 32 |
| Awal episode ditemukan | 14 | 20 |
| Alarm keliru | 8 | 12 |
| Awal episode terlewat | 26 | 20 |
| Recall | 35% | 50% |
| Precision | 63,6% | 62,5% |

Dari 196 tanggal dengan input layak, 16 tidak memiliki target lengkap. Tidak ada sinyal pada 16 tanggal itu. Tujuh kejadian hanya tertangkap V2 dan satu hanya tertangkap V1 B. Selisih alarm keliru per 100 malam memiliki interval 95% −1,61 hingga +6,63. Untuk selisih kejadian terlewat, intervalnya −7,87 hingga 0. Manfaat tambahan bergantung pada konsekuensi alarm keliru dan kejadian terlewat.

Contoh di bawah dipilih berdasarkan hasil untuk memperlihatkan pertukaran keputusan. Semua berasal dari jalur sensitivitas.

- **1 Oktober 2026.** V2 memberi sinyal pada skor 0,590. V1 B mendapat 0,268 dan tidak memberi sinyal. THI aktual 26,135 melampaui ambang 25,568.
- **15 Mei 2026.** V1 B memberi sinyal pada skor 0,298. V2 mendapat 0,246 dan melewatkannya. THI aktual 26,520 melampaui ambang 26,424.

## 4. Mengapa V2 terpilih?

Sebanyak 27 kandidat diuji dengan pelatihan yang selalu berakhir sebelum tahun validasi. Model terpilih memakai regresi Ridge dengan 37 prediktor cuaca lokal, regularisasi 75, lalu mengubah jarak perkiraan THI dari ambang menjadi skor risiko. Kalibrasi logistik memakai prediksi validasi maju. Model akhir belajar dari 1.933 malam, termasuk 218 awal episode, selama 2019–2025. Observasi Halim diuji untuk beberapa kandidat. Model terpilih hanya memakai Soekarno–Hatta.

Fitur mencakup perubahan suhu dan titik embun, riwayat THI 7 dan 21 hari, angin, tekanan, tutupan lapisan awan pertama, jarak pandang dan penanda hujan atau badai yang tercatat. Tiga koefisien terstandar dengan besar absolut tertinggi berasal dari titik embun sore, komponen angin timur–barat dan THI sore. Prediktor berkorelasi sehingga koefisien tidak dapat diartikan sebagai pengaruh sebab-akibat. Lihat [koefisien](results/ridge_coefficients.csv).

![Perbandingan validasi maju](results/validation.png)

Pada 747 malam validasi dengan 112 kejadian, 73 pilihan menghasilkan 25 temuan untuk V1 B, 26 untuk model fitur B yang dilatih ulang, 29 untuk pohon V1 B dan 32 untuk V2. Angka ini dipakai memilih kandidat sehingga dapat terlalu optimistis. Ketika pemilihan model diulang hanya dengan tahun validasi yang mendahului tahun penilaian, pilihan tahun 2024 dan 2025 secara keseluruhan menghasilkan 15 temuan dari 51 pilihan. V1 B menemukan 14. Pemeriksaan ini masih memakai data pengembangan yang sudah dikenal.

## 5. Memisahkan pengaruh model dan pengalokasian pilihan

Pada [diagnosis V1](../reports/MODEL_DIAGNOSIS.md), 7 dari 77 awal episode tertangkap pada 64 pilihan sepanjang 2024–2025. Hasil itu memasukkan semua malam dalam peringkat. Bila seluruh pilihan tetap tersedia tetapi difokuskan pada tanggal setelah malam biasa, hasilnya berubah jauh.

| Tanggal dan jatah | V1 B semua malam | V1 B fokus awal episode | V2 fokus awal episode |
|---|---:|---:|---:|
| Pengembangan 2024–2025, 64 pilihan | 7 | 23 | 25 |
| Sensitivitas 2026, 28 pilihan | 6 | 20 | 17 |

Hampir seluruh kenaikan historis dari 7 ke 25 berasal dari pengalihan jatah. Pada 2026 V1 B yang difokuskan bahkan menangkap tiga kejadian lebih banyak daripada V2 di jatah 28 pilihan tersebut. Jatah ini berbeda dari 18 pilihan pada analisis utama karena penyebutnya mencakup semua malam terverifikasi.

Memusatkan seluruh jatah pada awal episode mengabaikan lanjutan episode. Pada 281 malam dengan input dan target lengkap di jalur tambahan, V1 B menemukan 25 malam gerah termasuk 19 lanjutan. Strategi gabungan mempertahankan 19 lanjutan dan menemukan 5 awal episode, total 24. Strategi V2 khusus awal episode menemukan 17 dan tidak memilih malam lanjutan.

**Keputusan riset.** Pertahankan V1 B dan V2 berdampingan. Untuk jatah tetap, bandingkan keduanya pada tanggal setelah malam biasa dan tampilkan jumlah pilihan. Untuk sinyal sore, tampilkan jumlah benar dan alarm keliru bersama. Pengujian pada periode baru dengan mutu sumber konsisten diperlukan sebelum menilai manfaat operasional. Waktu kedatangan laporan tidak tersedia. Interval bersyarat pada model yang telah dilatih dan tidak mencakup ketidakpastian pemilihan model.

[Protokol](PROTOCOL.md) · [Peringkat kandidat](development/leaderboard.csv) · [Hasil ketat](dashboard_data/summary.json) · [Hasil tambahan](dashboard_data/sensitivity_413/summary.json) · [Audit](results/verification.json) · [Reproduksi](README.md)
