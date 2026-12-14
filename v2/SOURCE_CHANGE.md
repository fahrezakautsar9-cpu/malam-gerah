# Uji sensitivitas atas perubahan sumber 2026

Catatan 14 Desember 2026. Aturan mutu V1 yang mewajibkan bendera baik eksplisit menghasilkan 60 malam terverifikasi dan satu awal episode pada Januari–November 2026. Sesudah mengetahui keterbatasan ini, sebelum menghitung hasil model pada sumber baru, kami tetapkan pemeriksaan tambahan berikut.

Di berkas GHCNh stasiun IDU096749-1, sumber 413 mulai tercatat pada 27 Maret 2026 pukul 08.00 WIB. [Daftar sumber NOAA](results/ghcnh-source-list.pdf) mengidentifikasi 413 sebagai laporan METAR FM15/FM16 yang didekode NOAA/NCEI. [Dokumentasi GHCNh](../data/raw/ghcnh_DOCUMENTATION.pdf) halaman 12–13 membedakan kode kegagalan pemeriksaan gabungan dari kode lama yang bergantung pada sumber. Tabel itu tidak memberi kode lama 1 untuk sumber 413. Kolom mutu kosong tidak membuktikan bahwa semua pemeriksaan telah dilakukan.

Pertahankan aturan V1. Khusus jalur sensitivitas, terima juga pengamatan sumber 413 dengan bendera kosong, ID ICAO-WIII, tipe FM15 atau FM16, nilai tersedia, tanpa bendera gagal. Tambahkan batas kewajaran longgar untuk T, Td, angin dan jarak pandang. Pertahankan persyaratan T/Td sepasang, Td ≤ T, jam lengkap dan kalender yang sama. Batasi ke lokasi dan elevasi tetap. Jangan tambahkan sumber 412 atau 999. Tekanan serta jarak pandang yang tidak tersedia mengikuti imputasi median data latih yang dibekukan. Hitung seluruh periode Januari–November pada jalur ini secara terpisah. Hipotesis, target, model, koefisien, ambang, pembanding dan jatah pilihan sama dengan jalur ketat. Tidak memilih lagi kandidat atau mengoptimalkan ambang.

Perbedaan sumber, pembulatan T/Td dan cakupan prediktor membatasi perbandingan. Hasil sensitivitas bersifat tambahan setelah melihat masalah cakupan. Tidak boleh menggantikan hasil utama.

Rujukan arsip [NOAA GHCNh](https://www.ncei.noaa.gov/products/global-historical-climatology-network-hourly), [daftar sumber](https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/doc/ghcnh-source-list.pdf) dan [dokumentasi](https://noaa-ghcnh-pds.s3.amazonaws.com/hourly/doc/ghcnh_DOCUMENTATION.pdf).
