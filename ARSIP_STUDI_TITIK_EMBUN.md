# Serah terima Malam Gerah

**PARTIALLY READY · Paket inti Soekarno–Hatta siap digunakan. Replikasi Surabaya belum memenuhi syarat.**

## Cerita utama

Dengan jumlah pilihan sama, informasi tambahan titik embun mengganti tanggal yang ditemukan tanpa menghasilkan tambahan bersih. Pembaca dapat menelusuri sembilan malam yang baru ditemukan dan sembilan yang hilang. Simulasi ambang sore menemukan sembilan kejadian tambahan dengan dua belas alarm keliru tambahan. Kesimpulan harus memperlihatkan kedua evaluasi tersebut.

Hasil utama menggunakan 653 malam terverifikasi tahun 2024–2025, 130 kejadian gerah, dan 64 pilihan masing-masing model. TP A=25 dan B=25. Delta 0 per 100 pilihan dengan interval 95% −11,11 hingga +9,38. Penelitian bersifat eksploratif. Soekarno–Hatta berada di Tangerang dalam wilayah metropolitan Jakarta. Data merupakan cuaca luar ruang di sekitar stasiun.

## Berkas dan hubungan

Mulai dari dashboard_data/manifest.json. Versi paket 1.1-exploratory. Seluruh berkas di dalamnya disertai checksum. Ringkasan ada pada summary.json, semua eksperimen pada checks.json, narasi pada research_findings.json, probabilitas pada model_metrics.json, koefisien pada feature_importance.json dan hasil tahunan pada yearly_performance.json. Kalibrasi tersedia di calibration.json.

Hubungkan nights.csv ke hourly/IDU096749-1/2024.csv atau 2025.csv memakai night_id. pairs.json memuat left/right yang juga memakai night_id. coverage.csv mencakup tiga stasiun untuk menerangkan kelayakan, sehingga keberadaan baris stasiun tidak berarti hasil prediktif stasiun tersebut tersedia. Satuan dan definisi semua field inti ada di methods.md dan ../docs/DATA_DICTIONARY.md.

Nilai numerik mentah tetap presisi penuh. Tampilkan T/Td dalam °C, THI sebagai poin indeks, waktu WIB, probabilitas pada skala persen bila dibutuhkan. Kolom chosen_* merupakan pilihan tahunan. signal_* merupakan keputusan ambang validasi. rank_* memakai peringkat 1-based per tahun. Kosong berarti data atau hasil tak tersedia. Angka nol tetap nol.

Kalibrasi memakai array A/B dengan batas lower_bound dan upper_bound per kelompok. Metadata menjelaskan interval terbuka di kiri dan tertutup di kanan. Null pada batas berarti tak terhingga sesuai arahnya. Batas berasal dari validasi, bukan kuantil data uji.

## Pemetaan UX

| Kebutuhan | Sumber | Perilaku |
|---|---|---|
| Ringkasan | summary.json dan research_findings.json | Default gabungan 2024–2025, jatah 10%, satu stasiun. Cantumkan interval dan sifat eksploratif |
| Coba dua sore | pairs.json, nights.csv, hourly/ | 54 pasangan tersedia. Urutan pasangan ditetapkan dari prediktor. Sebelum pengungkapan, sembunyikan hasil aktual dan skor ketepatan pasangan |
| Malam yang berubah | nights.csv | y=1 dan chosen_B_10=1/chosen_A_10=0 untuk tambahan, kebalikannya untuk yang hilang. Beri akses setara ke keduanya |
| Keputusan sore | signal_A/B, summary.daily dan daily_coverage | Gunakan keputusan tetap. Tampilkan sinyal yang belum punya target terverifikasi |
| Jatah 5/20% | chosen_*_5/20 dan summary.budget_sensitivity | Kejadian y tetap sama. Untuk gabungan, jumlahkan hitungan per tahun. Interval tersedia untuk hasil gabungan |
| Tahun | yearly_performance.json | 2024 dan 2025. Subset diberi konteks eksplorasi. Tidak menghitung ulang pilihan setelah filter bulan |
| Sensitivitas | checks.json | Tampilkan target, jumlah kasus dan interval yang sesuai, termasuk perubahan sampel |
| Wilayah | manifest dan coverage.csv | Hasil hanya Soekarno–Hatta. Juanda/Halim tersedia untuk audit kelengkapan |
| Metode | methods.md, coverage.csv | Definisi malam, sumber, pembagian waktu, kehilangan data dan ketidakpastian |

**Contoh nyata** dapat diambil dari pair-001 (8 dan 25 Juni 2025), dipilih tanpa memakai hasil. Kasus keberhasilan/kegagalan dipilih dari daftar perubahan dengan tanggal paling awal, disebut secara eksplisit sebagai contoh berbasis hasil. Jangan mempresentasikan satu pasangan sebagai estimasi umum.

## Konsistensi dan keadaan kosong

Gunakan versi, stasiun, tahun, target, model dan jatah sebagai konteks. TP+FP harus sama dengan jumlah pilihan atau sinyal pada populasi verifikasi terkait. TP+FN sama dengan kejadian. Extra−lost sama dengan TP_B−TP_A. Interval gabungan tidak boleh dirata-ratakan dari interval per tahun. Nilai ringkasan dan ekspor berasal dari himpunan tanggal yang sama. Skor probabilities adalah probabilitas mentah dengan kalibrasi terbatas, bukan persentase keyakinan klinis.

Jika filter kosong, jelaskan apakah tidak ada kejadian, tidak ada perubahan, data tidak tersedia atau kombinasi belum dihitung. Pemilihan bulan hanya menyaring daftar kasus. Tampilkan jumlah baris terfilter dan tetap jelaskan lingkup ringkasan tahunan. Simpan keadaan navigasi di tautan, tetapi pilihan tebakan pembaca tidak perlu disimpan.

Seluruh UI, tata letak dan bentuk visual berada pada pengguna dan Antigravity. Alur rinci dan pemeriksaan UX tercantum dalam docs/MASTER_PLAN.md §7–8. Visual penelitian di reports/figures adalah artefak ilmiah yang dapat membantu memahami data.

## Kesiapan dan batas

Tersedia hasil utama, simulasi sore, kalibrasi, sensitivitas, 54 pasangan, data per jam, tabel cakupan, koefisien, model tersimpan dan laporan. Tidak tersedia replikasi prediktif Surabaya, perbandingan ERA5, validasi prospektif atau hasil uji pengguna dashboard. Antigravity dapat membangun pengalaman inti dari paket ini tanpa melatih model lagi. Rilis aplikasi dan deployment memerlukan instruksi pemilik proyek.
