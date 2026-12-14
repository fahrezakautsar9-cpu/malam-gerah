# Malam Gerah
## Rencana presentasi riset untuk LinkedIn

The Arich Research, 14 Desember 2026

**Judul sampul yang diusulkan**

> Malam Gerah  
> Bisakah kita mengenali malam gerah pertama sejak pukul empat sore?

**Cerita utama.** Pada 15 Mei dan 1 Oktober, suhu sore sama-sama 31°C. Hanya satu model memberi sinyal pada setiap tanggal, dan model yang memberi sinyal bergantian. Kedua malam ternyata memenuhi definisi awal episode. Setelah pembaca melihat dua contoh itu, ajak mereka menilai kedua metode pada seluruh tanggal yang memenuhi syarat.

**Pesan yang perlu diingat.** Dalam analisis tambahan, Ridge THI menemukan enam awal episode lebih banyak saat ambang harian dipakai. Ia juga menghasilkan empat alarm keliru tambahan. Ketika kedua model diberi 18 pilihan, masing-masing menemukan 12 kejadian. Uji utama hanya memuat satu kejadian sehingga belum cukup untuk menetapkan metode yang lebih unggul.

**Format usulan.** Sebelas halaman utama dalam bahasa Indonesia, termasuk sampul. Gunakan bidang potret 4:5 agar pembaca ponsel dapat mengikuti grafik tanpa memperbesar halaman. Siapkan PowerPoint yang bisa diedit dan PDF dari susunan yang sama saat produksi. Dua halaman teknis opsional disimpan untuk diskusi penelitian. Nama publik, tautan, dan kredit penulis mengikuti identitas yang sudah dikonfirmasi saat produksi.

## Penilaian dashboard

Tampilan Monograf memberi konteks penelitian sebelum pembaca membuka Workbench. Grafik delapan jam di pembuka dan fitur Putar Ulang 16.00 memberi cara yang mudah untuk menjelaskan kapan prediksi dibuat dan kapan hasilnya diketahui. Warna biru untuk Logistik L2 dan jingga untuk Ridge THI konsisten di seluruh perbandingan. Pertahankan keduanya dalam presentasi.

Tiga hal yang layak dibenahi sebelum membagikan dashboard secara luas.

- Di cakupan ketat, angka −23,3% mendapat penekanan besar meskipun hanya ada satu awal episode. Hitungan perubahan Brier benar. Akan lebih mudah dipahami jika pembuka mengutamakan 60 malam, satu kejadian dan fakta bahwa kedua model melewatkannya saat simulasi harian. Angka Brier dapat dibaca bersama definisinya pada bagian evaluasi.
- Pada lebar 390 piksel, grafik pertama baru mulai terlihat di bawah dua tombol dan sebagian area grafik berada di balik navigasi bawah saat halaman dibuka. Persingkat pengantar agar tanggal dan bentuk grafik muncul lebih awal. Gunakan istilah “Data tambahan” dengan penjelasan kode 413 saat diperlukan.
- Ganti “28 audit kriptografis” dengan “28 pemeriksaan integritas”. Daftar pemeriksaan mencakup checksum, batas waktu prediksi, rekonstruksi THI, kelengkapan kalender dan hitungan keputusan.

## Naskah dan bukti per halaman

### 01. Malam Gerah

Pakai judul dan pertanyaan sampul di atas. Tulis lokasi Soekarno–Hatta, Tangerang, serta The Arich Research. Ambil nuansa senja dan penekanan miring pada kata *Gerah* dari dashboard. Pertimbangkan potongan vertikal [ilustrasi senja](../dashboard/public/assets/hero-dusk-jakarta.png) setelah memeriksa kecocokan dan hak publikasinya. Beri kredit sebagai ilustrasi bila perlu.

### 02. Dua sore sama-sama 31°C

**Teks utama**  
“15 Mei 2026. Hanya Logistik L2 memberi sinyal.  
1 Oktober 2026. Hanya Ridge THI memberi sinyal.  
Malam mana yang akhirnya gerah?”

Perlihatkan catatan observasi pukul 16.00 WIB untuk dua tanggal. Titik embun masing-masing 25°C dan 24°C. Beri tanda “sinyal” dan “tanpa sinyal” yang terbaca tanpa warna. Tahan hasil malam sampai halaman berikutnya. Catat bahwa kedua kasus dipilih untuk ilustrasi dari analisis tambahan 2026. Suhu yang sama tidak berarti seluruh kondisi meteorologis identik.

### 03. Keduanya ternyata gerah

Bangun dua grafik garis dari delapan pengamatan per malam, pukul 22.00 sampai 05.00 WIB. Gunakan skala vertikal yang sama. Beri garis acuan ambang bulanan dan label terpisah untuk rata-rata aktual. Hanya rata-rata delapan jam yang dibandingkan dengan ambang untuk menetapkan kejadian.

| Tanggal sore | THI malam sebelumnya / ambangnya | THI malam aktual / ambangnya | Sinyal benar |
|---|---:|---:|---|
| 15 Mei | 26,381 / 26,424 | 26,520 / 26,424 | Logistik L2 |
| 1 Oktober | 25,559 / 25,950 | 26,135 / 25,568 | Ridge THI |

Jelaskan THI sebagai indeks suhu dan kelembapan udara luar ruang. Awal episode terjadi saat rata-rata melampaui persentil ke-90 bulan tersebut setelah malam sebelumnya berada di atau di bawah ambangnya sendiri. Pada 1 Oktober, malam sebelumnya mengikuti ambang September. Gunakan angka tanpa pembulatan untuk menentukan kejadian.

### 04. Dua cara memperkirakan risiko

**Regresi Logistik L2** menghitung peluang gerah secara langsung dari musim, THI malam sebelumnya, suhu dan titik embun sore. Pelatihan menggunakan seluruh malam yang layak pada 2019–2022.

**Regresi Ridge THI** memperkirakan nilai THI malam dengan 37 prediktor lokal, lalu mengubah jaraknya dari ambang menjadi peluang yang dikalibrasi. Pelatihan akhir mencakup 1.933 malam setelah malam biasa pada 2019–2025.

Tampilkan dua jalur perhitungan yang berakhir pada keputusan pukul 16.00. Jelaskan bahwa fitur, populasi dan periode pelatihan berbeda. Selisih hasil mencerminkan keseluruhan pendekatan.

### 05. Bagaimana pengujiannya?

Gunakan garis waktu dengan tiga baris yang memperlihatkan fungsi setiap periode. Ambang gerah bulanan dipelajari dari 2019–2022. Validasi maju 2023–2025 membandingkan 27 kandidat menggunakan data yang mendahului tahun penilaian. Januari–November 2026 menjadi periode uji setelah pilihan model dan ambang dibekukan.

Tulis satu kalimat tentang validasi pengembangan bila ruang cukup. Dalam 73 pilihan, Logistik L2 mengenali 25 awal episode dan Ridge THI mengenali 32. Tegaskan bahwa periode ini juga dipakai untuk memilih kandidat. Simpan rincian tahunan untuk lampiran.

### 06. Mengapa uji utama hanya punya satu kejadian?

Dari 334 tanggal, laporan stasiun mulai memakai sumber NOAA 413 pada 27 Maret 2026. Banyak laporan baru memiliki kolom mutu kosong. Perlihatkan dua hasil penyaringan berdampingan dari kalender yang sama.

| Aturan data | Malam terverifikasi | Awal episode |
|---|---:|---:|
| Uji utama dengan bendera mutu eksplisit | 60 | 1 |
| Analisis tambahan yang juga menerima sumber 413 setelah pemeriksaan terpisah | 180 | 40 |

Pada 21 Februari, satu-satunya kejadian di uji utama, kedua model tidak memberi sinyal harian. Ridge THI memasukkannya ke enam pilihan teratas saat seluruh periode diurutkan kembali. Bedakan kedua keputusan. Jelaskan bahwa kedua cakupan beririsan dan analisis tambahan ditentukan setelah masalah cakupan diketahui.

### 07. Dua belas temuan untuk tiap model

Tandai halaman 7–10 dengan “Analisis tambahan, Januari–November 2026”. Pada 180 malam, setiap model mendapat 18 pilihan. Masing-masing menangkap 12 dari 40 awal episode dan menghasilkan enam alarm keliru.

Adaptasi visual butir malam dari dashboard. Susun **40 kejadian aktual** dengan label langsung. Sembilan ditemukan keduanya, tiga hanya oleh Logistik L2, tiga hanya oleh Ridge THI, dan 25 terlewat keduanya. Pisahkan alarm keliru dari 40 kejadian ini.

Selisih bersih nol per 100 pilihan. Interval bootstrap 95% dari −20,0 sampai +27,8 berarti arah keunggulan belum pasti. Peringkat ini memakai keseluruhan periode dan hanya bisa dihitung secara retrospektif.

### 08. Enam temuan dan empat alarm keliru tambahan

Ketika keputusan dibuat setiap sore dengan ambang validasi masing-masing, jumlah sinyal dapat berbeda. Pakai dua batang horizontal bertumpuk berskala sama. Tempatkan nama model di samping batang, bedakan segmen benar dan keliru dengan label serta pola yang sama pada kedua batang.

| Model | Total sinyal | Temuan benar | Alarm keliru | Terlewat dari 40 |
|---|---:|---:|---:|---:|
| Logistik L2 | 22 | 14 | 8 | 26 |
| Ridge THI | 32 | 20 | 12 | 20 |

Angka enam merupakan selisih bersih. Tujuh kejadian hanya ditemukan Ridge THI dan satu hanya ditemukan Logistik L2. Hubungkan kembali dengan dua tanggal pembuka.

### 09. Seberapa tepat skor risikonya?

Jelaskan Brier sebagai rata-rata kuadrat selisih antara peluang prediksi dan hasil aktual. Nilai lebih rendah menunjukkan kesalahan lebih kecil. Tampilkan 0,1373 untuk Logistik L2 dan 0,1115 untuk Ridge THI. Selisih −0,0258 dengan interval 95% −0,0419 hingga −0,0094.

Rata-rata prediksi 13,1% dan 17,8% masih berada di bawah frekuensi kejadian aktual 22,2%. Gunakan satu garis acuan pada 22,2%. Bedakan kesalahan probabilitas dari banyaknya kejadian yang ditemukan pada 18 pilihan. Hindari istilah “akurasi 90%” untuk ROC-AUC.

### 10. Sasaran pemilihan ikut menentukan hasil

Pertanyaan tambahan untuk memperlihatkan pengaruh strategi. Apa yang berubah bila jumlah pilihan dihitung dari seluruh 281 malam dengan masukan dan target lengkap? Jelaskan dulu mengapa jatahnya berubah dari 18 menjadi **28 pilihan**.

Gunakan tiga batang yang mengukur jumlah awal episode yang tertangkap. Logistik L2 pada semua malam menemukan 6. Logistik L2 yang hanya memilih calon awal episode menemukan 20. Ridge THI dengan batasan yang sama menemukan 17. Ketika semua pilihan diarahkan pada awal episode, tidak ada tempat untuk malam lanjutan.

Ini analisis alokasi tersendiri. Pisahkan dari perbandingan utama 18 pilihan. Bila halaman terasa terlalu padat, pindahkan ke lampiran lengkap dan pertahankan satu kalimat kesimpulan di penutup.

### 11. Kapan tambahan sinyal itu berguna?

Kembali ke keputusan pembaca. “Jika enam awal episode tambahan bisa terdeteksi dengan empat alarm keliru tambahan, kapan pertukaran itu layak diterima?”

Ringkas bahwa pada jatah tetap 18 pilihan, kedua metode sama-sama menemukan 12 kejadian dalam analisis tambahan. Bukti utama terbatas pada satu kejadian. Penelitian mencakup cuaca luar ruang di sekitar satu stasiun. Kondisi kamar, kualitas tidur dan waktu penerimaan laporan secara langsung tidak diukur.

Cantumkan The Arich Research, periode, sumber NOAA GHCNh dan tautan publik jika sudah tersedia dan teruji. Jangan menaruh alamat 127.0.0.1 atau QR yang menuju laptop pemilik.

## Lampiran teknis opsional

**A. Validasi maju.** Tampilkan hasil Logistik L2 dan Ridge THI sesuai urutan tahun. Tahun 2023 menghasilkan 11 dan 11 dari 22 pilihan, 2024 menghasilkan 9 dan 14 dari 21, 2025 menghasilkan 5 dan 7 dari 30. Bila seleksi hanya menggunakan tahun validasi sebelumnya, evaluasi 2024–2025 menghasilkan 15 temuan dari 51 pilihan untuk kandidat terpilih dan 14 untuk Logistik L2. Sebutkan bahwa data ini telah digunakan dalam pengembangan.

**B. Ketidakpastian dan perubahan sumber.** Jelaskan bootstrap 2.000 kali dengan blok kalender 14 hari, pemeriksaan blok 7 dan 28 hari, ambang sinyal 0,28085 dan 0,40056, sumber 413, serta imputasi median latih untuk tekanan dan jarak pandang yang hilang. Periode April–November adalah bagian dari analisis tambahan. Model tidak dilatih ulang dalam setiap bootstrap.

## Peta bukti untuk produksi

| Halaman | Sumber |
|---|---|
| 2–3 | [Catatan per tanggal](../v2/dashboard_data/sensitivity_413/nights.csv) dan [delapan pengamatan per malam](../v2/dashboard_data/sensitivity_413/hourly.csv). Hubungkan date dengan night dalam WIB. |
| 4–5 dan A | [Protokol](../v2/PROTOCOL.md), [validasi per tahun](../v2/dashboard_data/development.csv), [seleksi tahun sebelumnya](../v2/results/prior_selection.csv) dan [laporan riset](../v2/RESULTS.md). |
| 6 | [Uji utama](../v2/dashboard_data/summary.json), [perubahan sumber](../v2/SOURCE_CHANGE.md) dan [cakupan bulanan](../v2/dashboard_data/coverage.csv). |
| 7–9 dan B | [Hasil analisis tambahan](../v2/dashboard_data/sensitivity_413/summary.json). Gunakan fixed 10, daily, metrics dan uncertainty untuk blok 14 hari. |
| 10 | [Perbandingan strategi alokasi](../v2/dashboard_data/allocation.csv), baris 2026. |
| 11 | [Arsip NOAA GHCNh](https://doi.org/10.25921/jp3d-3v19), [definisi dan keterbatasan](../v2/DATA.md). |

## Arahan produksi setelah rencana disetujui

Pertahankan nuansa biru malam dan teks gading pada sampul. Pakai biru dan jingga dengan label tertulis untuk identitas model. Gambar ulang grafik dari CSV atau JSON agar teks dan datanya dapat disunting. Gunakan satu grafik utama per halaman. Hindari tangkapan layar dashboard penuh yang memaksa pembaca memperbesar teks.

Sebelum publikasi, periksa PDF pada tampilan ponsel selebar 390 piksel. Pastikan cakupan, penyebut, sumber dan kesimpulan terbaca tanpa catatan pembicara. Uji semua tautan di luar lingkungan lokal. Cocokkan kembali setiap angka dengan paket riset, terutama perbedaan antara 18 dan 28 pilihan serta dua kelompok 60 dan 180 malam.
