# Malam Gerah · Brief untuk Antigravity

**The Arich Research | Studi perbandingan dua pendekatan estimasi awal episode gerah**

## Tugas pertama untuk Antigravity

Baca brief ini dan periksa [manifest data](v2/dashboard_data/manifest.json). **Balasan pertamamu hanya berisi pertanyaan pilihan ganda tentang UI. Tunggu jawaban saya sebelum membuat desain, menulis kode, atau mengubah berkas.**

Saya ingin memilih dari ide yang kamu kembangkan sendiri. Gunakan bahasa Indonesia yang santai. Mulai dari keputusan yang paling memengaruhi pengalaman membaca penelitian ini.

1. Ajukan satu pertanyaan tentang arah desain dashboard. Tawarkan tiga konsep orisinal dengan nama singkat dan pilihan **A, B, C**. Buat perbedaan antaropsi mudah dibayangkan.
2. Untuk setiap konsep, jelaskan apa yang saya lihat saat pertama membuka dashboard, bagaimana pembaca membandingkan dua metode, dan satu konsekuensi dari pilihan itu. Kaitkan langsung dengan temuan Malam Gerah.
3. Tandai satu konsep yang kamu rekomendasikan dan jelaskan alasannya dalam satu kalimat. Sediakan pilihan **D** untuk menggabungkan ide atau meminta alternatif. Saya cukup menjawab dengan huruf.
4. Setelah saya memilih, ajukan pertanyaan UI berikutnya sesuai jawaban saya. Tanyakan satu keputusan setiap kali. Jika tersedia kontrol pilihan interaktif, gunakan kontrol itu. Kalau tidak, gunakan opsi berhuruf di chat.
5. Setelah arah desain cukup jelas, rangkum pilihan saya dan tunggu persetujuan untuk mulai implementasi.

Seluruh ide visual datang dari Antigravity. Belum ada gaya, warna, tata letak, tipografi, jenis grafik, atau teknologi yang ditetapkan. Gunakan bagian berikut sebagai acuan isi riset.

## Pertanyaan penelitian

> Pukul empat sore, setelah malam yang biasa saja, seberapa baik kita bisa mengenali bahwa malam ini akan menjadi awal episode gerah?

Studi ini membandingkan **dua cara memperkirakan risiko pada tanggal yang sama**. Cara pertama langsung menghitung peluang malam gerah. Cara kedua memperkirakan tingkat panas lembap malam lebih dulu, lalu menghitung peluangnya melewati batas gerah.

| Nama publik | Nama singkat | Apa yang diestimasi |
|---|---|---|
| **Regresi Logistik L2** | Logistik L2 | Mengestimasi peluang malam gerah langsung dari musim, kondisi malam sebelumnya, suhu dan titik embun sore. Model pembanding dilatih pada seluruh malam yang memenuhi syarat pada 2019–2022. |
| **Regresi Ridge THI** | Ridge THI | Mengestimasi rata-rata indeks suhu–kelembapan (THI) dari 37 prediktor lokal. Jarak estimasi dari ambang bulanan diubah menjadi peluang dan dikalibrasi. Model dilatih khusus pada malam setelah malam biasa pada 2019–2025. |

Gunakan nama teknis di semua teks untuk pembaca, termasuk legenda, keterangan, pilihan, teks aksesibilitas dan ekspor. Hindari penomoran versi, label lama atau baru, serta klaim bahwa satu metode pasti unggul. Kedua model berbeda dalam fitur, periode dan sampel pelatihan. Perbandingan mengukur kinerja kedua pendekatan secara keseluruhan. Jelaskan riwayat pelatihannya secara akurat.

## Cara membaca hasil

- **Lokasi dan waktu.** Observasi luar ruang di Soekarno–Hatta, Tangerang. Keputusan disimulasikan pada pukul 16.00 WIB. Ini penelitian historis. Tidak tersedia bukti waktu penerimaan laporan untuk prakiraan langsung.
- **Awal episode.** Rata-rata THI delapan jam pengamatan pukul 22.00–05.00 melampaui persentil ke-90 bulan tersebut. Satu malam sebelumnya harus lengkap dan berada di atau di bawah ambang bulannya sendiri. Ambang dihitung dari 2019–2022. Kondisi kamar, tidur, dan kesehatan tidak diukur.
- **Dua pertanyaan keputusan.** Pada jatah tetap, berapa awal episode yang ditemukan jika kedua model boleh memilih jumlah tanggal yang sama? Dalam simulasi harian, berapa kejadian yang ditemukan dan berapa alarm keliru jika tiap model mengikuti ambangnya sendiri? Peringkat satu periode penuh hanya dapat dihitung setelah periode berakhir.
- **Dua cakupan data.** Uji utama Januari–November 2026 hanya memiliki 60 malam terverifikasi dan satu awal episode. Sumber pengamatan berubah pada 27 Maret. Analisis sensitivitas yang menyertakan sumber NOAA 413 memiliki 180 malam terverifikasi dan 40 awal episode. Kedua cakupan beririsan. Jangan menjumlahkannya. Selalu nyatakan cakupan di dekat angka yang dibahas.

### Angka acuan untuk pemeriksaan

Seluruh angka berikut berasal dari **analisis sensitivitas Januari–November 2026**. Ambil nilai dari data saat implementasi.

| Ukuran | Logistik L2 | Ridge THI |
|---|---:|---:|
| Awal episode ditemukan dengan 18 pilihan | 12 | 12 |
| Sinyal harian terverifikasi | 22 | 32 |
| Awal episode ditemukan lewat sinyal harian | 14 | 20 |
| Alarm keliru harian | 8 | 12 |
| Awal episode terlewat pada simulasi harian | 26 | 20 |
| Brier score, lebih rendah lebih baik | 0,1373 | 0,1115 |

Pada jatah yang sama, masing-masing menemukan 12 dari 40 kejadian. Tiga kejadian hanya ditemukan Logistik L2 dan tiga lainnya hanya ditemukan Ridge THI. Selisih bersih nol. Interval 95% berkisar dari −20,0 hingga +27,8 kejadian per 100 pilihan. Dalam simulasi harian, Ridge THI memberi 10 sinyal lebih banyak. Enam tambahan bersih merupakan temuan benar dan empat merupakan alarm keliru.

Dua contoh dari simulasi harian memperlihatkan kedua arah perbedaan. Pada **1 Oktober 2026**, hanya Ridge THI yang memberi sinyal benar. Pada **15 Mei 2026**, hanya Logistik L2 yang memberi sinyal benar. Keduanya dipilih setelah melihat hasil.

## Referensi integrasi internal

Gunakan [paket perbandingan awal episode](v2/dashboard_data/manifest.json). Folder `dashboard_data/` di akar proyek berisi studi titik embun terdahulu. Pertahankan nama kolom, berkas, bobot model dan checksum asli. Terapkan pemetaan nama saat membaca data untuk ditampilkan.

| Kunci internal | Nama untuk pembaca |
|---|---|
| `V1_B` | Regresi Logistik L2 |
| `V2` atau `weather_ridge75` | Regresi Ridge THI |
| `V2_raw` | Ridge THI sebelum kalibrasi |
| `refit_B` | Logistik L2 khusus awal episode |
| `V1_A` | Logistik L2 tanpa titik embun sore |
| `V1_tree_B` | Histogram Gradient Boosting |
| `persistence` | Persistensi THI malam sebelumnya |

- [Uji utama](v2/dashboard_data/summary.json) dan [analisis sensitivitas](v2/dashboard_data/sensitivity_413/summary.json) masing-masing memiliki `nights.csv`, `hourly.csv` dan `coverage.csv` di folder yang sama. Gunakan satu cakupan untuk seluruh angka dalam suatu perbandingan. Hubungkan `date` ke `night` menggunakan tanggal sore WIB.
- Gunakan `fixed["10"].models` untuk jatah 10%, `daily` untuk simulasi sore, `metrics` untuk kualitas probabilitas, dan `uncertainty` untuk interval. Untuk perbandingan harian utama gunakan ambang validasi maju pada `daily.V1_B` dan `daily.V2`.
- Pada data per malam, `risk` menandai tanggal yang memenuhi syarat prediksi, `verified` menandai hasil yang bisa diperiksa, dan `onset` menandai awal episode. Nilai kosong berarti tidak tersedia. `pick_*` dan `signal_*` menjawab pertanyaan yang berbeda. Filter bulan tidak mengubah peringkat periode penuh.
- [Validasi pengembangan](v2/dashboard_data/development.csv) memakai 2023–2025 untuk memilih kandidat. [Analisis alokasi](v2/dashboard_data/allocation.csv) memisahkan pengaruh perubahan sasaran dari perubahan metode. Keduanya memiliki penyebut berbeda dari uji utama.
- [Laporan lengkap](v2/RESULTS.md) · [Kontrak data](v2/DATA.md) · [Perubahan sumber](v2/SOURCE_CHANGE.md) · [Pemeriksaan integritas](v2/results/verification.json)

**Mulai percakapan dengan pertanyaan UI pertama dan pilihan konsepmu. Setelah itu tunggu jawaban saya.**
