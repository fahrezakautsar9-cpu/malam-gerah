# Malam Gerah · Rencana penelitian dan UX dashboard

**Versi 1.0 · 13 Desember 2026 · Rancangan untuk ditinjau sebelum pelaksanaan**

> **Pertanyaan untuk pembaca**  
> Dua sore di tempat yang sama punya suhu hampir sama. Apakah titik embun pukul empat membantu kita memperkirakan malam mana yang akan lebih gerah?

**Tujuan riset.** Ukur berapa banyak malam dengan panas lembap tinggi yang dapat dikenali jika informasi titik embun sore ditambahkan ke suhu sore, musim, dan kondisi malam sebelumnya. Bandingkan kedua model pada tanggal dan jumlah pilihan yang sama.

**Pembagian kerja.** Astra 6 Analitis memegang protokol, data, analisis, bukti, narasi hasil, dan kontrak data. Pengguna bersama Antigravity menentukan seluruh UI. Bagian UX menetapkan apa yang perlu dipahami pembaca, apa yang bisa mereka lakukan, dan bagaimana sistem merespons.

**Cara memakai dokumen.** Untuk menilai gagasan, baca §1 dan §6. Untuk analisis, gunakan §2–6 dan daftar kerja §9. Untuk Antigravity, baca §1, §7 dan §8. Dokumen ini adalah rencana. Semua angka desain di bawah merupakan usulan yang dikunci sebelum melihat hasil. Pelaksanaan menunggu instruksi baru dari pemilik proyek.

## 1. Kontribusi yang ingin diuji

Penelitian ini berpusat pada satu perubahan keputusan. Bayangkan dua daftar dengan jumlah malam yang sama. Daftar A dipilih dengan informasi cuaca dasar. Daftar B mendapat tambahan titik embun sore. Kita bisa melihat tanggal mana yang berpindah daftar, memeriksa cuaca malamnya, lalu menghitung manfaat bersih perubahan itu.

Titik embun memberi petunjuk tentang banyaknya uap air di udara. Nilai prediktifnya beberapa jam kemudian masih perlu dibuktikan. Bahkan jika hasilnya kecil, pembaca bisa mengetahui seberapa jauh suhu dan kondisi malam sebelumnya sudah cukup untuk pertanyaan ini.

| Pertanyaan | Bukti yang harus tersedia | Kedudukan |
|---|---|---|
| Apakah tambahan titik embun membantu memilih malam paling gerah di wilayah Jakarta? | Selisih malam gerah yang tertangkap pada jatah 10% per tahun, disertai interval ketidakpastian | Satu uji utama |
| Pada sore yang suhunya hampir sama, seberapa sering urutan kedua malam diprediksi dengan benar? | Persentase pasangan yang diurutkan dengan tepat oleh A dan B dibandingkan rata-rata THI malam aktual | Uji sekunder yang mendasari cerita pembuka |
| Bisakah aturan yang ditetapkan sebelumnya dipakai sore demi sore? | Frekuensi sinyal, malam terlewat, alarm keliru, dan kualitas probabilitas memakai ambang yang dibekukan | Uji penggunaan retrospektif |
| Apakah manfaatnya juga terlihat menjelang subuh? | Hasil ketika target hanya memakai pukul 03.00–05.00 | Uji ketahanan |
| Apakah pola serupa muncul di wilayah Surabaya? | Protokol sama, data dan model lokal tersendiri, hasil dilaporkan terpisah | Replikasi |
| Sejak jam berapa informasinya mulai berguna? | Perbandingan pukul 12.00, 14.00, dan 16.00 pada tanggal yang sama | Eksplorasi opsional |

### Posisi dalam literatur

Tren panas lembap dan paparan malam panas di Asia Tenggara sudah dibahas. BMKG juga menyediakan informasi iklim perkotaan. Kebaruan yang diusulkan terletak pada kombinasi waktu keputusan, tambahan satu variabel, evaluasi berpasangan pada kapasitas tetap, serta penelusuran tanggal yang mengubah kesimpulan. Status kebaruan tetap terbuka sampai kajian pustaka selesai. [Tren panas Asia Tenggara](https://pubmed.ncbi.nlm.nih.gov/32182463/) · [Paparan panas malam di Asia Tenggara](https://www.sciencedirect.com/science/article/pii/S2210670726008103) · [BMKG Iklim Urban Jakarta](https://iklim.bmkg.go.id/id/urban-jakarta/)

Sebelum mengunduh data, telusuri literatur Inggris dan Indonesia di Google Scholar, OpenAlex dan GARUDA. Gabungkan istilah “nighttime humid heat”, “hot night prediction”, “afternoon dew point”, “incremental skill”, “fixed alert budget”, “prediksi malam panas”, “titik embun sore”, nama kota dan Asia Tenggara. Catat tanggal pencarian, kata kunci, tautan, lokasi, jam prediksi, target, pembanding dan cara validasi. Baca juga studi yang hasilnya lemah. Jika ditemukan desain yang sepadan, jelaskan kontribusi sebagai replikasi atau perluasan geografis.

### Pilihan lingkup

- **Inti yang dipilih** adalah studi historis satu stasiun di wilayah Jakarta, dilanjutkan replikasi independen bila data Surabaya memenuhi syarat. Ini memberi satu pertanyaan utama yang bisa selesai dengan komputasi ringan.
- **Alternatif yang dipertimbangkan** berupa studi banyak kota berbasis data grid. Cakupannya lebih luas, tetapi satu sel grid dapat mencampur kondisi kawasan berbeda. Jadikan analisis grid sebagai pemeriksaan terpisah jika tersedia.
- **Produk yang direncanakan** berupa cerita data interaktif dengan arsip prediksi historis. Prakiraan langsung memerlukan penilaian tersendiri atas keterlambatan laporan dan kinerja saat dipakai sehari-hari.

## 2. Data dan batas kelayakan

### Sumber dan cakupan

1. Prioritaskan observasi stasiun per jam NOAA GHCNh. Periksa identitas stasiun, koordinat, elevasi, zona waktu, perubahan lokasi, jenis laporan, satuan, kode kosong dan bendera mutu. ISD bisa menjadi sumber alternatif setelah memeriksa asal laporan yang sama. Hindari menghitung dua arsip dari satu observasi sebagai bukti independen. [NOAA GHCNh](https://www.ncei.noaa.gov/access/search/data-search/global-historical-climatology-network-hourly/) · [NOAA ISD](https://www.ncei.noaa.gov/products/land-based-station/integrated-surface-database)
2. Gunakan satu stasiun tetap per wilayah. Prioritaskan kestabilan lokasi, kelengkapan jam penting dan panjang rekaman. Bila seri di bandara terpilih, sebut nama stasiun dan wilayah sebenarnya. Batasi interpretasi pada cuaca luar ruang di sekitar stasiun.
3. ERA5-Land dapat dipakai untuk melihat apakah pola besar muncul pada sumber data lain. Pisahkan hasil dan jelaskan resolusi spasialnya. Hindari menambal pengamatan target yang hilang dengan reanalisis. [Copernicus ERA5-Land](https://cds.climate.copernicus.eu/datasets/reanalysis-era5-land-timeseries?tab=download)

### Aturan pemilihan sebelum melihat performa

- Upayakan 12 tahun kalender lengkap terbaru. Per 13 Desember 2026, kandidat awal adalah 2014–2025. Cari rentang berurutan yang lolos audit dengan akhir terbaru dan panjang 10–12 tahun. Dahulukan stasiun stabil, lalu tahun akhir terbaru, panjang seri, proporsi malam lengkap, dan ID stasiun sebagai pemecah seri. Catat semua kandidat dan alasan eliminasi.
- Syarat usulan untuk analisis utama adalah sedikitnya 75% tanggal berpasangan lengkap pada setiap tahun, 50% pada setiap kombinasi bulan dan tahun, serta 100 malam valid per bulan kalender dalam bagian pelatihan untuk menghitung ambang. Gunakan jumlah tanggal kalender sebagai penyebut kelengkapan. Audit cakupan memakai waktu, metadata dan validitas laporan sebelum membuka hasil uji.
- Jika laporan rutin berselang tiga jam, tawarkan studi eksploratif terpisah dengan jam pengamatan yang benar-benar tersedia. Jika seri stabil hanya 7–9 tahun, sisakan dua tahun terakhir untuk evaluasi eksploratif dan satu tahun sebelumnya untuk validasi. Di bawah tujuh tahun atau ada perubahan lokasi yang tak terurai, keluarkan audit kelayakan dan cari stasiun berikutnya.
- Replikasi Surabaya mengikuti aturan sama. Utamakan tahun yang sama jika lolos. Jika tahunnya berbeda, nyatakan perbedaan itu dan bandingkan hanya periode yang tumpang tindih untuk klaim lintas wilayah. Hasil Jakarta tetap bisa berdiri sendiri.

Keluaran audit harus menjelaskan perjalanan satu tanggal dari kalender ke sampel akhir. Laporkan jumlah tanggal tanpa data sore, tanpa malam sebelumnya, tanpa target lengkap, gagal mutu, dan lolos. Catat alasan pertama yang menggugurkan setiap tanggal serta semua alasan tambahan. Periksa apakah kehilangan data terkonsentrasi pada jam, bulan, tahun, atau suhu sore tertentu.

## 3. Definisi satu malam

**Unit analisis** adalah satu pasangan stasiun dan tanggal sore D, menggunakan WIB (UTC+7). Simpan waktu asli dan waktu lokal. Konversi dilakukan sebelum menetapkan tanggal. Contoh lintas tahun, malam 31 Desember mencakup 1 Januari hingga pukul 05.00. Tahun evaluasinya mengikuti tanggal sore.

| Waktu lokal | Informasi | Penggunaan |
|---|---|---|
| D−1 pukul 22.00 hingga D pukul 05.00 | Rata-rata indeks malam sebelumnya | Kedua model |
| D pukul 15.30 hingga 16.00 | Pasangan suhu dan titik embun dari laporan valid terakhir sampai 16.00 | Suhu untuk A dan B, titik embun sore hanya untuk B |
| D pukul 16.00 | Batas informasi prediksi | Catat umur laporan dan status ketersediaannya |
| D pukul 22.00 hingga D+1 pukul 05.00 | Delapan jam sasaran, termasuk kedua ujung | Verifikasi hasil malam |
| D+1 pukul 03.00 hingga 05.00 | Tiga jam terakhir | Pemeriksaan khusus dini hari |

Untuk setiap jam malam pilih laporan valid terdekat dalam ±15 menit, utamakan yang lebih awal jika seri. Simpan waktu aktual. Selesaikan duplikat berdasarkan mutu dan prioritas sumber yang ditetapkan lebih dahulu. Pasangkan suhu dan kelembapan pada laporan yang sama. Tolak kode hilang, konflik tak terselesaikan, RH di luar 0–100%, dan titik embun yang melebihi suhu di luar toleransi pembulatan sumber. Catat semua koreksi. Untuk analisis utama wajib ada 8 dari 8 jam pada target dan malam sebelumnya. Ulangi sebagai sensitivitas dengan minimal 6 dari 8 jam, termasuk minimal dua sampel pukul 03.00–05.00. Gunakan rerata jam valid dan laporkan perbedaan sampel.

Jika arsip hanya menyimpan waktu observasi, gunakan istilah **simulasi berdasarkan waktu pengamatan**. Untuk menyatakan informasi sudah diterima pukul 16.00, perlu bukti waktu penerimaan. Data setelah batas waktu, rekap satu hari penuh, dan revisi yang baru diketahui kemudian tidak boleh masuk sebagai prediktor.

### Target dan definisi yang perlu dijaga

Hitung indeks suhu–kelembapan (THI) setiap jam memakai suhu udara T dalam °C dan kelembapan relatif RH dalam persen. Rumus mengikuti lampiran BMKG. Rata-ratakan hasil per jam dengan bobot yang sama. [BMKG, Status Iklim dan Kualitas Udara Indonesia 2024, lampiran THI](https://iklim.bmkg.go.id/bmkgadmin/storage/buletin/1105%20Layout%20Climate%20State%202024.pdf#page=94)

`THI_jam = 0,8 × T + (RH × T) / 500`

Gunakan satu metode RH yang konsisten per seri. Bila perlu menurunkan RH dari suhu dan titik embun Td, gunakan rasio tekanan uap jenuh pada Td dan T. Simpan metode, unit dan pemeriksaan terhadap pasangan RH terukur jika tersedia. [Rujukan rumus tekanan uap NOAA/NWS](https://preview.weather.gov/media/epz/wxcalc/rhTdFromWetBulb.pdf)

`e(x) = 6,112 × exp(17,67 × x / (x + 243,5))`  
`RH = 100 × e(Td) / e(T)`

- Hitung persentil ke-90 (P90) dari rata-rata THI malam untuk setiap stasiun dan bulan kalender di periode latih, menggunakan semua malam dengan target lengkap di periode tersebut. Gunakan interpolasi linier dan simpan presisi penuh. Bulan mengikuti D.
- Tetapkan kejadian jika rata-rata THI malam **lebih besar dari** P90 setempat. Bekukan 12 ambang per stasiun untuk validasi dan uji. Pada data uji, persentase kejadian boleh berbeda dari 10%.
- Istilah **gerah** berarti panas lembap luar ruang yang tinggi dibanding malam pada bulan yang sama di stasiun itu. Untuk menyatakan kondisi bertahan sampai dini hari, periksa target 03.00–05.00 secara langsung. Pengalaman tidur, kondisi di dalam rumah dan dampak kesehatan berada di luar pengukuran.
- Dua angka 10% memiliki peran terpisah. P90 menentukan kejadian aktual berdasarkan riwayat. Jatah 10% menentukan jumlah tanggal yang boleh dipilih model di evaluasi utama. Mengganti jatah pilihan tidak mengubah label kejadian.

## 4. Eksperimen yang hemat komputasi

### Pembagian waktu dan pencegahan kebocoran

Sisihkan tiga tahun terakhir sebagai uji akhir terkunci dan dua tahun sebelumnya sebagai validasi. Semua tahun lebih awal menjadi pelatihan. Untuk kandidat 2014–2025, pembagiannya 2014–2020, 2021–2022, dan 2023–2025. Tentukan versi data, aturan, prediktor, keluaran dan ukuran keberhasilan sebelum melihat kinerja uji akhir.

1. Bentuk kalender penuh dan pasangkan malam sebelumnya berdasarkan tanggal persis. Hari yang hilang harus tetap menjadi celah. Ambil data penyangga di kedua ujung agar malam pertama dan terakhir bisa dibentuk.
2. Pada setiap batas periode, cek waktu terakhir label bagian sebelumnya mendahului prediksi pertama bagian berikutnya. Riwayat malam kemarin yang sudah selesai boleh dipakai. Seluruh transformasi, ambang kejadian dan parameter model dipelajari dari masa lalu.
3. Gunakan evaluasi awal berurutan di dalam periode latih jika panjang seri memadai. Mulai setelah tersedia minimal 100 malam valid untuk setiap bulan kalender, perluas satu tahun setiap kali, dan evaluasi tahun berikutnya. Pakai maksimal tiga tahun evaluasi terakhir yang tersedia. Hitung ulang transformasi dan P90 per putaran. Bila tidak ada putaran yang memenuhi syarat, catat keterbatasan tersebut dan gunakan blok validasi yang tersedia. Tujuannya menemukan masalah kestabilan dan kebocoran lebih awal.
4. Latih ulang spesifikasi terpilih pada seluruh periode latih. Gunakan dua tahun validasi untuk memeriksa kalibrasi dan menetapkan ambang sinyal sore. Bekukan model dan semua ambang sebelum uji. Pertahankan model yang sama selama tiga tahun uji agar perubahan kinerjanya terlihat.
5. Buka uji akhir sekali untuk seluruh perbandingan yang sudah didaftarkan. Setiap perubahan sesudahnya masuk catatan analisis eksploratif. Simpan skor, waktu, ambang dan keputusan per tanggal agar analisis lanjutan tidak perlu melatih ulang.

### Pembanding dan model

| Nama | Masukan | Fungsi |
|---|---|---|
| Acuan musiman | Frekuensi kejadian per bulan dalam data latih | Acuan kualitas probabilitas |
| Persistensi | THI malam sebelumnya dikurangi P90 bulan malam itu | Menilai manfaat mengandalkan keadaan kemarin |
| A · Tanpa titik embun sore | Sinus dan kosinus bulan, rata-rata THI malam sebelumnya, suhu sore | Regresi logistik dasar |
| B · Dengan titik embun sore | Semua masukan A ditambah titik embun sore | Regresi logistik yang diuji |
| C · Opsional | Pasangan model pohon dengan masukan A dan B masing-masing | Memeriksa kemungkinan pola nonlinier |

Perbandingan utama selalu B dikurangi A. Keduanya sudah mengetahui kelembapan malam sebelumnya melalui THI. Gunakan tanggal persis sama, standardisasi dari data latih, regularisasi L2 yang sama (usulan C=1), dan bobot alami tiap malam. Laporkan juga berapa hari A sebenarnya dapat berjalan saat titik embun sore hilang. Ini memperlihatkan biaya cakupan tambahan.

**Penghematan.** Satu tabel per jam yang sudah bersih, satu tabel per malam, dua regresi utama dan dua acuan sudah cukup untuk menjawab pertanyaan inti. Gunakan CPU. Simpan hasil per tahap berdasarkan versi data dan protokol. Jika diperlukan, batasi pembanding pohon pada satu konfigurasi ringan yang ditetapkan saat validasi. Penjelasan utama memakai tanggal yang berubah pilihan. Simpan analisis tambahan untuk pertanyaan yang memang belum terjawab.

## 5. Cara menghitung manfaat

### A. Uji utama · Jumlah malam terpilih sama

Untuk setiap tahun uji dan stasiun, ambil N tanggal valid bersama. Urutkan skor tiap model dari tertinggi. Pilih K = pembulatan ke bawah dari 0,10 × N untuk masing-masing model. Pecahkan skor yang sama melalui urutan tetap yang dihasilkan dari ID stasiun dan tanggal dengan benih identik, independen dari hasil. Bila K nol, tandai tidak dapat dinilai. Simpan semua pilihan per tahun sebelum menggabungkannya.

| Kelompok tanggal | Jika aktual gerah | Jika aktual biasa |
|---|---|---|
| Dipilih A dan B | Keduanya menangkap | Keduanya keliru |
| Hanya dipilih B | Kejadian tambahan yang ditemukan B | Alarm keliru yang ditambahkan B |
| Hanya dipilih A | Kejadian yang terlepas saat memakai B | Alarm keliru yang dihindari B |
| Di luar kedua daftar | Keduanya melewatkan | Keduanya tepat melewati |

Nilai utama adalah **tambahan malam gerah yang dikenali per 100 pilihan**, dihitung dari jumlah lintas tahun. TP berarti tanggal yang dipilih dan memang mengalami kejadian.

`Δ = 100 × (ΣTP_B − ΣTP_A) / ΣK`

Selisih bersih dalam jumlah malam harus sama dengan kejadian yang hanya ditemukan B dikurangi kejadian yang hanya ditemukan A. Laporkan juga N, K, jumlah kejadian E, jumlah alarm keliru (K − TP), malam terlewat (E − TP), presisi (TP/K) dan proporsi kejadian tertangkap (TP/E). Semua persentase ditampilkan bersama penyebutnya. Jika E nol, proporsi tertangkap tidak terdefinisi.

**Contoh hitung sintetis untuk memeriksa logika.** Dari 100 malam dengan 12 kejadian, A dan B sama-sama memilih 10. Empat kejadian ditemukan keduanya, dua hanya oleh A, tiga hanya oleh B, tiga terlewat keduanya. A menemukan 6, B menemukan 7. Hasil bersihnya satu tambahan per 10 pilihan atau 10 per 100 pilihan. A memberi empat alarm keliru, B tiga. Contoh ini hanya untuk pemeriksaan aritmetika dan tidak boleh masuk paket hasil publik.

Pemeringkatan memakai seluruh skor selama satu tahun. Sebut sebagai **perbandingan historis dengan jatah sama**. Mengetahui peringkat tahunan pada sore bersangkutan akan memerlukan skor masa depan.

### B. Simulasi keputusan sore demi sore

Untuk A dan B masing-masing, ambil P90 skor prediksi dua tahun validasi sebagai ambang sinyal tetap. Gunakan tanggal validasi yang persis sama ketika kedua model dapat mengeluarkan skor, terlepas dari kelengkapan target malam itu. Pada setiap tanggal uji keluarkan sinyal jika skor melebihi ambang. Gunakan hanya informasi hingga pukul 16.00 hari itu. Laporkan jumlah sinyal aktual per 100 malam, jumlah benar, keliru, terlewat, tingkat cakupan input dan kasus tanpa keputusan. Frekuensi aktual boleh menyimpang dari 10%.

Hitung keputusan pada semua tanggal yang memiliki masukan, termasuk ketika verifikasi malamnya hilang. Jika hanya suhu yang valid dalam jendela sore, A boleh memakai suhu valid terakhir untuk laporan cakupan. Jika keduanya dapat berjalan, A dan B wajib memakai suhu dari laporan yang sama. Laporkan jumlah sinyal yang tidak bisa diverifikasi. Nilai akurasi hanya pada tanggal dengan hasil teramati, serta bandingkan A dan B pada himpunan bersama. Pisahkan data hilang dari keputusan tidak mengeluarkan sinyal.

Bandingkan dua selisih pada tanggal bersama yang dapat diverifikasi, yaitu kejadian yang terlewat dan alarm keliru per 100 malam. Sebut B lebih baik secara deskriptif bila keduanya tidak meningkat dan sedikitnya satu berkurang. Gunakan aturan kebalikan untuk A. Jika satu membaik dan satu memburuk, tulis “B menangkap … kejadian tambahan dengan … alarm keliru tambahan” atau arah sebaliknya. Jika sama, laporkan setara pada dua hitungan itu. Tampilkan interval berpasangan untuk keduanya dengan blok §5C dan keputusan sore tetap. Klaim manfaat operasional memerlukan nilai kerugian tiap kesalahan serta ketersediaan data aktual.

### C. Ketidakpastian, probabilitas dan ketahanan

- **Interval utama.** Gunakan 2.000 pengulangan bootstrap berpasangan dalam blok 14 hari kalender per stasiun dan tahun. Ambil blok berurutan dengan pengembalian sampai panjang tahun terpenuhi, lalu potong ke panjang semula. Pertahankan tanggal kosong dalam blok. Gunakan sampel yang sama untuk A dan B, hitung ulang N, K, peringkat dan Δ tiap kali. Ambil persentil 2,5 dan 97,5. Catat benih, pengulangan valid, dan sensitivitas panjang blok 7 dan 28 hari. Interval ini bersyarat pada model yang dilatih serta tahun yang teramati.
- **Kualitas probabilitas.** Bandingkan Brier score, selisih terhadap acuan musiman, kurva kalibrasi berisi jumlah kasus per kelompok dan average precision beserta prevalensi aktual. Untuk kalibrasi, bentuk lima kelompok menurut batas skor validasi, gabungkan batas duplikat. Jika prediksi probabilitas tidak andal, gunakan istilah “skor urutan” dan tampilkan verifikasi historis.
- **Ketahanan definisi.** Ganti satu hal setiap kali. Coba jatah 5% dan 20%, target P95, rerata THI pukul 03.00–05.00, dan rerata suhu malam tanpa RH. Untuk target baru hitung ulang P90 atau P95 terkait pada data latih dan latih kembali A serta B. Pertahankan prediktor utama. Ini membantu membedakan kemampuan memprediksi panas lembap dari kemampuan memprediksi suhu.
- **Ketahanan sampel.** Bandingkan kalender lengkap dengan aturan 6/8, tampilkan hasil per tahun, lalu hilangkan satu tahun uji secara bergiliran untuk melihat ketergantungan pada satu periode. Laporkan hasil yang arahnya berbalik. Musim atau bulan dapat ditelusuri jika kejadian cukup. Gunakan jumlah mentah bila suatu kelompok berisi kurang dari 20 kejadian.
- **Pemeriksaan tambahan bila anggaran tersedia.** Ganti Td sore dengan RH sore pada model B. Suhu dan RH bersama-sama juga memuat informasi kelembapan. Bandingkan bentuk penyajian variabelnya tanpa mengklaim adanya sumber informasi independen. Untuk eksplorasi waktu, gunakan jendela 30 menit sebelum setiap batas dan tanggal yang lengkap di ketiga jam.

### D. Aturan membaca hasil sebelum melihat angka

Gunakan batas kerja 5 tambahan per 100 pilihan sebagai contoh besaran yang layak diperhatikan, setara satu tambahan setiap 20 pilihan. Batas ini usulan editorial untuk studi, perlu dibekukan atau disesuaikan dengan pengguna hasil sebelum uji. Cantumkan interval dan jumlah riil agar pembaca dapat menilai sendiri.

| Kondisi interval 95% untuk Δ | Pernyataan yang boleh dibawa ke ringkasan |
|---|---|
| Seluruh interval di atas 0 | Ada bukti tambahan manfaat pada sampel uji. Bila batas bawah mencapai 5, manfaat juga melampaui batas kerja. |
| Seluruh interval di bawah 0 | Model tambahan mengenali lebih sedikit malam gerah dengan kapasitas sama. Tampilkan kejadian yang hilang. |
| Interval meliputi 0 | Arah manfaat masih belum pasti. Laporkan rentang kemungkinan kerugian dan manfaat. |
| Seluruh interval berada dalam −5 hingga +5 | Tambahkan keterangan bahwa besaran yang kompatibel dengan data berada dalam rentang kecil menurut batas kerja. |

Baris terakhir dapat berlaku bersama salah satu dari tiga baris pertama. Jika kurang dari 50 kejadian uji atau 50 pilihan total, status ringkasan menjadi **bukti terbatas** dan utamakan hitungan langsung. Ambang kecukupan tersebut merupakan aturan pelaporan konservatif. Nilai lebar interval tetap menentukan presisi. Tampilkan hasil pemeringkatan bersama dua selisih simulasi, terutama ketika arah hasilnya berbeda. Hasil satu tempat tidak otomatis berlaku di tempat lain.

### E. Uji cerita pembuka · Dua sore yang hampir sama

Bangun semua kandidat dengan aturan §7.2 sebelum membuka hasil. Telusuri urutan kandidat yang sudah dibekukan, ambil pasangan pertama lalu lewati pasangan berikutnya jika salah satu tanggal sudah digunakan. Dengan begitu, satu malam ekstrem hanya bisa menyumbang sekali. Laporkan jumlah kandidat, pasangan unik yang dipertahankan, proporsi tanggal uji terwakili dan sebaran bulannya.

Untuk setiap pasangan, cek apakah skor model lebih tinggi pada malam dengan rata-rata THI aktual lebih tinggi. Hitung 1 untuk urutan benar, 0 untuk urutan salah, dan 0,5 untuk skor seri. Sisihkan THI aktual yang identik pada presisi pengukuran, lalu laporkan jumlahnya. Bandingkan skor rata-rata A dan B pada pasangan yang sama. Ini pengujian tambahan atas urutan intensitas oleh model yang dilatih untuk kejadian ekstrem. Jika tersedia kurang dari 30 pasangan yang dapat dinilai, tampilkan hitungan kasus dan batasi cerita pada contoh. Jelaskan bahwa hasil hanya mewakili sore yang memenuhi kriteria pencocokan.

## 6. Bentuk hasil penelitian yang akan diserahkan

**Pertanyaan pembuka untuk publik** mengikuti §1 dan dijawab oleh evaluasi pasangan di §5E. Lanjutkan dengan hasil utama pada semua tanggal valid. Jika pasangan terlalu sedikit, buka dengan “Berapa malam gerah tambahan yang bisa dikenali dari titik embun sore?” Gunakan bahasa prediksi dan batasi penjelasan pada cuaca yang terukur.

### Naskah hasil dengan ruang untuk data nyata

> Di [nama stasiun], selama [tahun uji], ada [E] malam gerah dari [N] malam yang bisa diperiksa. Dengan [K] pilihan per model, informasi dasar mengenali [TP_A] malam dan tambahan titik embun mengenali [TP_B]. Model dengan titik embun menemukan [tambahan] kejadian yang sebelumnya terlewat, sekaligus kehilangan [hilang] kejadian yang sebelumnya tertangkap. Selisih bersihnya [angka bertanda] malam.
>
> Per 100 pilihan, selisihnya [Δ] dengan interval 95% [bawah, atas]. [Kesimpulan menurut §5D]. Saat aturan yang sudah ditentukan dipakai setiap sore, A mengeluarkan [jumlah] sinyal dan B [jumlah]. [Konsekuensi untuk malam terlewat dan alarm keliru].
>
> Dari [jumlah pasangan] pasang sore yang suhunya hampir sama, [hasil urutan A dan B]. [Temuan dini hari]. [Hasil replikasi atau alasan belum tersedia]. Temuan berlaku untuk [cakupan stasiun, periode dan kelengkapan].

Pilih verba sesuai arah selisih. Saat Δ nol gunakan “hasil bersih sama” dan cek apakah tanggal yang dipilih tetap berbeda. Setiap angka yang disalin ke naskah harus bisa dilacak ke versi data, model, stasiun, jatah, dan daftar tanggal.

### Paket bukti minimum

1. **Ringkasan satu halaman** berisi pertanyaan, hasil bersih, ketidakpastian, arti praktis dan batas cakupan.
2. **Tabel bukti** berisi hasil per tahun dan gabungan, matriks perpindahan pilihan, simulasi sore, kalibrasi, sensitivitas, dan replikasi jika layak.
3. **Catatan kasus** berisi satu pasangan sore yang dipilih tanpa melihat hasil, satu perbaikan dan satu kegagalan bila tersedia. Setiap kasus menyertakan tanggal dan observasi per jam.
4. **Lampiran reproduksi** berisi sumber, tanggal pengambilan, identitas data, keputusan pengolahan, catatan perubahan protokol, konfigurasi, versi perangkat, benih dan aturan penggunaan kembali.

## 7. UX dashboard untuk Antigravity

### Siapa yang datang dan apa yang mereka bawa pulang

| Pengguna | Tujuan | Tanda berhasil |
|---|---|---|
| Pembaca umum di ponsel | Memahami apakah informasi sore membantu | Dalam 30 detik dapat menyebut lokasi, arah hasil dan satu batasannya |
| Pembaca yang penasaran | Melihat sendiri kapan model benar atau salah | Dapat mencoba sepasang malam, membuka hasil, lalu menemukan contoh lain |
| Analis atau peninjau | Memeriksa apakah perbandingan adil | Dapat menemukan periode latih, ambang, penyebut, data yang gugur dan tabel untuk menghitung ulang hasil |

**Alur singkat** mengikuti Ringkasan → Perubahan pilihan → Kesimpulan.  
**Alur pengalaman** mengikuti Coba dua sore → Buka kondisi malam → Periksa seluruh sampel.  
**Alur audit** mengikuti Hasil per tahun → Daftar tanggal → Observasi per jam → Metode dan unduhan.

Ketiga alur berbagi konteks stasiun, periode dan versi data. Pembaca dapat langsung membuka salah satunya lewat tautan. Urutan, penempatan, gaya visual dan seluruh keputusan UI merupakan wilayah pengguna dan Antigravity.

### 7.1 Ringkasan · “Seberapa banyak titik embun membantu?”

- Mulai dari stasiun utama, seluruh tahun uji, jatah 10%, dan definisi P90. Nyatakan bahwa ini studi historis. Tampilkan nama stasiun sesungguhnya, periode, jumlah malam yang dapat diperiksa, dan total kejadian.
- Dahulukan perbandingan “A menemukan … dari …, B menemukan … dari … dengan jumlah pilihan yang sama”. Sertakan jumlah tambahan dan yang hilang, arah hasil, serta ringkasan ketidakpastian. Jika data belum cukup, jelaskan alasannya di tempat kesimpulan.
- Sediakan jalur ke “Lihat malam yang berubah”, “Coba dua sore” dan “Bagaimana dihitung?”. Pembaca dapat memahami kesimpulan tanpa menyelesaikan simulasi.
- Pisahkan makna “jatah pilihan” dari “malam gerah”. Saat jatah berubah, jelaskan mengapa jumlah kejadian aktual tetap sama.

### 7.2 Coba dua sore · “Malam mana yang kamu perkirakan lebih gerah?”

**Pemilihan kasus.** Gunakan hanya tanggal uji dengan delapan jam lengkap dari stasiun, bulan dan tahun yang sama. Jarak antartanggal minimal tujuh hari, selisih suhu sore maksimal 0,5°C, selisih THI malam sebelumnya maksimal 1 poin, dan selisih titik embun sore minimal 2°C. Prioritaskan pasangan dengan selisih suhu terkecil, lalu selisih THI sebelumnya terkecil. Pecahkan seri dengan urutan deterministik yang bebas dari label. Simpan ID pasangan dan alasan pemilihan. Jika kandidat kosong, tawarkan contoh dari periode lain dengan persetujuan pembaca. Jangan longgarkan kriteria diam-diam.

1. **Sebelum membuka malam.** Beri konteks stasiun dan dua tanggal. Perlihatkan suhu sore serta kondisi malam sebelumnya. Pembaca bisa memilih sore pertama, kedua, “sulit dibedakan”, atau langsung melihat hasil.
2. **Ketika titik embun dibuka.** Jelaskan dengan satu kalimat apa yang baru diketahui. Pembaca dapat mengubah dugaan. Pilihan hanya berlaku di sesi tersebut. Jangan menampilkan label aktual, urutan berdasarkan hasil, atau ringkasan yang membocorkan jawaban pasangan.
3. **Sesudah mengungkap hasil.** Perlihatkan perjalanan kedua malam dari pukul 22.00 sampai 05.00, nilai rata-rata, ambang lokal dan status masing-masing. Sorot apa yang terjadi menjelang subuh. Bila keduanya gerah atau keduanya biasa, jelaskan bahwa dua malam dapat memiliki intensitas berbeda dalam kategori yang sama.
4. **Kembali ke bukti.** Jelaskan bahwa pasangan ini mengilustrasikan satu situasi. Tawarkan semua pasangan yang cocok atau seluruh periode uji. Pisahkan contoh kegagalan dan keberhasilan yang sengaja dipilih berdasarkan hasil dari permainan tebak dua sore.

Opsi “sore berikutnya” menggunakan urutan pasangan yang telah disimpan. Buka jawaban hanya atas permintaan. Jika tautan mengarah langsung ke hasil terbuka, sediakan cara mengulang dari tahap awal.

### 7.3 Perubahan pilihan · “Tanggal apa yang membuat selisihnya berubah?”

Pembaca memilih daftar “Hanya ditemukan dengan titik embun”, “Terlewat setelah menambah titik embun”, “Ditemukan keduanya”, atau “Terlewat keduanya”. Mulai dari malam yang benar-benar gerah. Beri akses setara ke alarm keliru dan semua tanggal valid. Jumlah setiap kelompok harus cocok dengan §5A.

Saat membuka tanggal, tunjukkan informasi yang tersedia pukul 16.00, posisi tanggal di masing-masing daftar, batas K, kondisi malam aktual dan selisih terhadap ambang. Jelaskan mengapa status pilihan berubah lewat peringkatnya. Tampilkan hasil simulasi ambang tetap dengan label tersendiri. Kembali ke daftar harus mempertahankan filter, tanggal terakhir, posisi baca dan fokus.

**Contoh alur saat hasil bersih nol.** Bila dua model menemukan jumlah yang sama pada tanggal berbeda, ajak pembaca melihat pertukaran tersebut. Bila seluruh pilihan identik, terangkan bahwa kedua daftar sama untuk jatah itu dan arahkan ke jatah lain yang tersedia.

### 7.4 Dua cara menilai prediksi · “Apa yang bisa diketahui saat itu?”

| Keadaan | Yang bisa diubah | Yang harus dijelaskan |
|---|---|---|
| Perbandingan tahunan | Stasiun, tahun uji penuh atau gabungan, jatah 5%, 10%, 20% | Jumlah pilihan A dan B sama. Prioritas ditentukan setelah semua skor tahun itu tersedia. |
| Simulasi pukul 16.00 | Stasiun dan tahun uji | Ambang berasal dari validasi. Jumlah sinyal boleh berbeda. Tampilkan frekuensi, jumlah benar, keliru, terlewat, dan sinyal tanpa verifikasi. |
| Pemeriksaan ketahanan | Jenis target dan tahun yang telah dihitung | Pembaca melihat definisi aktif, model yang dipakai dan ukuran sampelnya. Kembali ke hasil utama tersedia dalam satu tindakan. |

Jika pengguna memilih subset, bawa status “eksplorasi” bersama ringkasannya. Hasil utama selalu dapat dipulihkan. Saat melihat satu tahun, gunakan pilihan yang dihitung pada tahun penuh. Penyaringan daftar per bulan atau tanggal hanya menyaring contoh. Pertahankan konteks angka populasi dan beri tahu jumlah baris yang terlihat.

### 7.5 Metode dan keterbatasan · “Bisakah saya menghitung ulang?”

Mulai dari contoh satu malam, kemudian buka penjelasan indeks per jam, ambang bulanan, asal data, tanggal yang gugur, aturan pelatihan, ketidakpastian dan perbedaan kedua evaluasi. Sediakan tabel hasil dan daftar keputusan dalam format yang dapat diunduh sesuai ketentuan sumber. Sertakan satuan, zona waktu, versi, penyebut dan filter aktif. Tautan bagikan membuka kembali konteks yang sama.

### 7.6 Perilaku lintas alur

- **Perubahan stasiun** memeriksa ulang tahun, ambang dan ketersediaan pasangan. Jika tahun hilang, jelaskan penyesuaian dan tampilkan rentang baru. Hindari menyandingkan angka stasiun lama dengan judul baru saat memuat.
- **Keadaan kosong** membedakan nol kejadian, nol perubahan pilihan, data belum tersedia, sampel terlalu kecil dan kegagalan memuat. Berikan tindakan yang sesuai, seperti memilih semua tahun, melihat cakupan, atau mencoba lagi.
- **Keterbacaan** mensyaratkan penjelasan istilah saat pertama muncul, nilai beserta satuan, penyebut untuk rasio, dan padanan teks atau tabel untuk setiap informasi interaktif. Semua aksi dapat dilakukan lewat sentuhan dan papan ketik. Pembaca layar menerima perubahan ringkasan. Kesimpulan tidak bergantung pada warna atau gerakan penunjuk.
- **Ponsel dan koneksi lambat** memprioritaskan ringkasan. Data per jam diminta ketika pembaca membuka suatu malam. Kegagalan rincian mempertahankan hasil agregat yang sudah valid. Pembaca dapat membatalkan atau kembali tanpa kehilangan konteks.
- **Tautan versi lama** menampilkan versi yang diminta jika tersedia. Jika versi tidak ditemukan, jelaskan keadaan itu sebelum menawarkan versi terkini. Pilihan tebakan pribadi dikecualikan dari tautan.

## 8. Kontrak serah terima untuk Antigravity

Gunakan satu paket hasil berversi. Seluruh skor, ambang, keputusan dan ringkasan berasal dari perhitungan analitis yang sama. Antigravity menentukan platform, navigasi visual, tipografi, warna, komponen, bentuk grafik dan tata letak. Kontrak berikut menentukan makna dan hubungan data. Nama berkas merupakan usulan untuk fase implementasi mendatang.

| Keluaran yang direncanakan | Isi minimum | Kebutuhan UX |
|---|---|---|
| `manifest.json` | Versi data dan protokol, sumber, zona waktu, stasiun, periode yang tersedia, definisi target, jatah yang didukung, daftar berkas dan checksum | Mengetahui kombinasi yang benar-benar tersedia |
| `coverage.csv` | Stasiun, tahun, bulan, tanggal kalender, jumlah lolos tiap tahap, alasan eksklusi dan perubahan lokasi | Menjelaskan cakupan dan data hilang |
| `summary.json` | ID analisis, mode evaluasi, stasiun, tahun atau gabungan, target, jatah, N, E, K, TP, FP, FN, TN per model, Δ, interval, hitungan perpindahan, status bukti | Ringkasan, hasil tahunan dan perbandingan |
| `nights.csv` | ID malam, tanggal D, jam observasi, T, Td, THI sebelumnya, mutu, THI aktual, P90, label, skor A/B, peringkat, pilihan per jatah, sinyal tetap, status verifikasi | Menelusuri setiap keputusan |
| `hourly/<station>/<year>.csv` | ID malam, tanggal dan jam lokal aktual, jam sasaran, T, RH, THI, asal dan mutu | Dua sore dan rincian malam |
| `pairs.json` | ID pasangan, dua ID malam, selisih prediktor, aturan, urutan, dan jenis contoh | Mengulang pengalaman tanpa memilih berdasarkan hasil |
| `checks.json` | Metrik probabilitas, kalibrasi, hasil sensitivitas, jumlah kasus, interval yang tersedia, keterbatasan dan alasan hasil ditiadakan | Meninjau ketahanan kesimpulan |
| `methods.md` | Kamus data, formula, catatan versi, protokol, penyimpangan, lisensi, dan cara mereproduksi angka utama | Audit dan penggunaan ulang |

**Kunci konsistensi.** ID malam dibentuk dari ID stasiun dan tanggal D lokal. Sertakan versi, target dan ID analisis pada tabel turunan yang dapat memiliki beberapa baris untuk malam yang sama. Skor probabilitas disimpan pada skala 0–1, RH pada 0–100, Δ dalam tambahan per 100 pilihan, dan waktu berformat ISO 8601 dengan offset. Simpan angka penuh, pembulatan hanya saat dibaca. Nilai kosong memakai alasan eksplisit. Untuk seluruh simulasi sore, kosongkan K dan Δ kapasitas tetap. Gunakan jumlah sinyal masing-masing model dan dua selisih per 100 malam sesuai §5B.

**Paket minimal yang dapat dipakai.** Satu stasiun yang lolos, hasil utama, simulasi sore, ketidakpastian, tabel cakupan, daftar tanggal dan metode. Pasangan contoh, replikasi, dan analisis jam tambahan mengikuti ketersediaan. Jika suatu kombinasi belum dihitung, jelaskan apa yang tersedia. Hindari menghitung interval baru dari rata-rata interval per tahun.

### Pemeriksaan penerimaan UX yang direncanakan

Setelah UI dibuat oleh pemilik proyek dan Antigravity, usulkan sesi singkat bersama tiga pembaca umum dan dua orang berlatar analisis. Minta mereka menyelesaikan tugas berikut tanpa diarahkan. Ini pemeriksaan kualitatif awal.

1. Dalam 30 detik, sebutkan lokasi, apa yang diprediksi, dan model mana yang lebih banyak menemukan kejadian atau mengapa hasil belum pasti.
2. Buka pasangan sore, buat dugaan, periksa kondisi pukul 05.00, lalu jelaskan mengapa satu contoh belum mewakili semua malam.
3. Temukan satu tanggal yang terlewat atau jelaskan mengapa kelompok itu kosong. Kembali ke hasil semula.
4. Ubah jatah dari 10% menjadi 20%. Jelaskan mengapa jumlah kejadian aktual tetap sama. Buka simulasi sore dan jelaskan mengapa jumlah sinyal kedua model bisa berbeda.
5. Untuk peninjau analitis, hitung kembali selisih bersih dari daftar tanggal dan cocokkan dengan ringkasan. Buka tautan yang sama di perangkat lain dan periksa konteksnya.

Target awal minimal empat dari lima pembaca memahami hasil utama dan perbedaan kedua evaluasi, serta kedua peninjau mampu merekonstruksi angka. Salah tafsir sebagai prakiraan langsung, risiko kesehatan individual atau cakupan seluruh kota perlu diperbaiki sebelum rilis.

## 9. Urutan kerja Astra 6 Analitis setelah mendapat instruksi pelaksanaan

Gunakan ruang proyek terpisah untuk Malam Gerah. Pilihan teknis hemat yang diusulkan adalah Python, pandas atau Polars, NumPy, scikit-learn dan Parquet untuk penyimpanan internal. Data hasil untuk Antigravity mengikuti §8. Seluruh jalur di bawah merujuk ke proyek mendatang.

| Selesai | Tahap dan bagian yang dibaca | Keluaran yang harus bisa ditinjau | Syarat untuk melanjutkan |
|---|---|---|---|
| ☐ | 0 · Posisi riset, §1 | Catatan literatur, protokol versi pertama, daftar klaim yang diuji | Satu pertanyaan utama, pertanyaan sekunder, batas interpretasi dan kriteria pilihan stasiun tertulis |
| ☐ | 1 · Kelayakan, §2–3 | Inventaris stasiun, contoh laporan sumber, tabel cakupan per jam dan bulan, rentang tahun | Kelayakan Jakarta diputuskan sebelum pelatihan. Jika gugur, ikuti jalur alternatif §2 |
| ☐ | 2 · Pembentukan malam, §3 | Tabel per jam, tabel per malam, kamus data, jumlah eksklusi dan ambang bulanan | Satu rekaman per kunci, waktu terurut, label bisa direkonstruksi, data masa depan terpisah |
| ☐ | 3 · Pengembangan, §4–5 | Acuan, model A/B, hasil validasi, aturan seri dan ambang sinyal, daftar pasangan dari masukan sore | Semua keputusan yang memengaruhi hasil terkunci. Simpan versi data, model dan protokol |
| ☐ | 4 · Evaluasi utama, §5 | Prediksi uji, peringkat, perpindahan pilihan, interval, simulasi sore, uji pasangan dan ketahanan inti | Hitungan cocok per tahun dan gabungan. Simpulan mengikuti aturan pelaporan |
| ☐ | 5 · Replikasi, §2 dan §4–5 | Hasil Surabaya atau catatan kendala kelayakan | Aturan metodologis sama, parameter lokal sendiri, perbedaan periode dan cakupan disebutkan |
| ☐ | 6 · Hasil dan serah terima, §6–8 | Ringkasan, paket bukti, berkas berversi, kamus nilai kosong dan alur UX | Angka dapat dihitung ulang dari tanggal. Semua klaim memiliki sumber. Paket siap dibaca Antigravity |

### Lima pemeriksaan penting saat implementasi kelak

| Risiko | Kondisi yang diperiksa | Hasil yang diharapkan |
|---|---|---|
| Salah tanggal atau kebocoran | Malam 31 Desember, laporan pukul 16.01, dan hari sebelumnya kosong | Jam 05.00 masuk ke tanggal sore yang benar. Laporan terlambat dikeluarkan. Riwayat yang hilang tidak diisi dari dua hari lalu |
| Ambang berubah karena masa depan | Ubah hanya data target periode uji pada salinan pemeriksaan | P90 latih, ambang validasi dan skor prediksi yang tidak menggunakan observasi tersebut sebagai riwayat tetap identik |
| Salah hitung tambahan | Contoh sintetis §5A, seri pada posisi K dan N yang bukan kelipatan sepuluh | K sama persis, pilihan bisa diulang, selisih TP sama dengan tambahan dikurangi kehilangan |
| Nol disamakan dengan kosong | Nol kejadian, titik embun hilang, sinyal tanpa target, pasangan kosong | Pisahkan nol terukur, rasio tak terdefinisi, model tidak dapat berjalan dan observasi tidak lengkap |
| Angka berubah saat dijelajahi | Buka hasil gabungan, pilih satu tahun, filter daftar per bulan, buka satu tanggal, kembali dan bagikan | Ringkasan konsisten dengan lingkupnya. Tanggal, versi, penyebut dan hasil ekspor dapat ditelusuri |

### Cara menjaga biaya analisis

- Mulai dengan metadata dan sampel terbatas untuk memahami format. Audit cakupan lebih luas hanya untuk kandidat stasiun yang masuk akal. Gunakan kembali data lokal yang versinya cocok.
- Jalankan inti terlebih dahulu. Replikasi memakai alur yang sama. Pohon, perbandingan jam tambahan dan data grid berada di prioritas terakhir. Hindari pencarian parameter besar untuk dua regresi utama.
- Simpan satu catatan progres ringkas sesudah setiap tahap berisi versi input, keluaran, keputusan, temuan, kendala dan langkah berikutnya. Berikan hanya bagian dokumen, ringkasan tabel dan catatan yang diperlukan pada sesi lanjutan.
- Jika suatu tahap gagal, ulangi dari tahap terdampak paling awal. Penggantian sumber, perubahan definisi target atau pembukaan ulang data uji harus dicatat. Versi lama tetap bisa ditelusuri.

### Instruksi singkat yang bisa dipakai pada sesi berikutnya

> **Untuk Astra 6 Analitis, setelah pemilik proyek meminta mulai.** Baca §1–3 dan §9. Kerjakan tahap 0–1 dahulu untuk menilai kebaruan dan kelayakan stasiun. Berikan keputusan layak, eksploratif, atau data belum memadai beserta jumlah observasi, periode, dan alasan. Ikuti tahapan berikutnya sesuai lingkup yang diizinkan. Pertahankan perbandingan A/B pada tanggal sama, pisahkan hasil tahunan dari simulasi pukul 16.00, dan sampaikan hasil negatif atau tidak pasti dengan bobot yang sama. Gunakan paket §8 untuk serah terima ke Antigravity.
>
> **Untuk pengguna dan Antigravity, saat desain dimulai.** Gunakan §6–8 sebagai pedoman pengalaman pembaca. Keputusan visual milik kalian. Pastikan pembaca dapat mengetahui hasil, menguji dugaan tanpa bocoran, menelusuri tanggal yang berubah, memahami ketidakpastian dan menghitung ulang kesimpulan. Sampai paket hasil tersedia, setiap keadaan contoh diberi label ilustrasi.

**Definisi selesai untuk penelitian mendatang.** Pembaca dapat menjelaskan kapan tambahan titik embun membantu, berapa kali bantuan itu mengubah keputusan, seberapa besar ketidakpastiannya, dan pada kondisi mana bukti belum cukup. Peninjau dapat menelusuri satu angka dari ringkasan sampai ke observasi per jam.
