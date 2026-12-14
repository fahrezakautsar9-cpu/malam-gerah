# Audit akhir penelitian

13 Desember 2026. **PARTIALLY READY — analisis inti dan paket Antigravity siap; replikasi geografis belum memenuhi kelayakan.**

## Pemeriksaan yang berhasil

- Enam pemeriksaan logika kalender, pemilihan kapasitas, penghitungan kejadian dan data hilang lulus melalui src/verify_logic.py. Data buatan dipakai hanya pada pemeriksaan ini, bukan hasil penelitian.
- Tiga puluh pemeriksaan integritas lulus melalui src/verify_research.py. Rincian ada di tables/verification.json: identitas tanggal unik, agregasi target ke observasi per jam, fitur malam sebelumnya tanpa melompati data hilang, masukan sebelum batas waktu, ambang berbasis latih, model tersimpan mereproduksi skor, rekonsiliasi keputusan, batas kalibrasi berbasis validasi, pasangan tanpa pemakaian ulang tanggal, bootstrap lengkap, checksum dan JSON standar.
- Review terpisah oleh reviewer yang hanya membaca tidak menemukan kesalahan ilmiah atau hitungan kritis. Reviewer mengonfirmasi 653 malam, 130 kejadian, 64 pilihan masing-masing model, TP 25/25, TP sinyal harian 24/33, 54 pasangan, serta minimum 106 target per bulan kalender latih.
- Pipeline analisis dan publikasi artefak dijalankan ulang setelah koreksi ekspor. Hasil utama dan interval identik. Versi aktual Python dan dependensi ada di config/environment.json. Notebook pembaca hasil disiapkan tetapi belum dieksekusi; perhitungan penelitian berasal dari skrip yang dijalankan.
- Data berasal dari NOAA GHCNh; metadata pencarian literatur dan manifest akuisisi disimpan. Observasi mentah tidak disintesis. Klaim kebaruan dunia tidak dibuat.

## Masalah yang ditemukan dan perbaikan

1. Batas kelompok kalibrasi awalnya dihitung tetapi tidak diekspor. Kini setiap kelompok mempunyai lower_bound/upper_bound, metadata penutupan interval dan representasi null untuk batas tak terhingga. Pemeriksaan tambahan merekonstruksi batas dari validasi serta menghitung kembali keanggotaan, ukuran dan rata-rata tiap kelompok.
2. Parameter beku tersebar di implementasi sementara konfigurasi dapat diedit. src/protocol_settings.py kini menolak konfigurasi komputasi yang menyimpang. Seed dan default bootstrap dibaca dari konfigurasi yang sudah divalidasi. Perubahan tiap parameter diuji agar gagal secara eksplisit; protokol baru memerlukan revisi kode dan review. Guard ini bukan dukungan konfigurasi analisis arbitrer.
3. Endpoint NOAA utama tidak stabil selama akuisisi. Data diambil dari mirror S3 resmi yang URL dan checksum-nya dicatat. ISD sampel tidak digabungkan ke GHCNh.
4. Seri awal tidak memenuhi kelengkapan 10–12 tahun. Jalur eksploratif tujuh tahun dalam master plan dipakai berdasarkan audit sebelum pemodelan. Ini penguncian lokal, bukan preregistrasi eksternal bertanggal yang dapat diverifikasi pihak ketiga.

## Keterbatasan tersisa

Satu stasiun bandara, 2019–2025, hanya dua tahun uji. Data hilang dapat menyeleksi sampel; kesamaan koordinat tidak membuktikan homogenitas instrumen. Tidak tersedia latensi penerimaan laporan, validasi prospektif, pengukuran kondisi dalam rumah, tidur atau kesehatan. Interval bootstrap bersyarat pada model tetap. Analisis pasangan dan waktu keputusan bersifat deskriptif tanpa interval khusus. Empat tahun latih tidak cukup untuk expanding-window yang tetap menyediakan minimal 100 target per bulan. Replikasi Juanda dan pemeriksaan tambahan ERA5 tidak tersedia. Penelusuran pustaka terarah belum merupakan tinjauan sistematis lengkap.

UI, uji pengguna dan deployment berada di luar pelaksanaan ini. Antigravity dapat menggunakan paket inti tanpa menjalankan model kembali. Jawaban setiap pertanyaan penelitian tersedia di RESEARCH_ANSWERS.md.
