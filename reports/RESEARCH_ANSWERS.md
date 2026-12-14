# Jawaban pertanyaan penelitian

13 Desember 2026. Hasil eksploratif Soekarno–Hatta, bukan seluruh wilayah Jakarta. A memakai musim, THI malam sebelumnya dan suhu sore; B menambahkan titik embun sore.

| Pertanyaan dalam master plan | Jawaban berdasarkan hasil |
|---|---|
| Apakah titik embun membantu memilih malam gerah pada kapasitas sama? | Belum terbukti. Pada 653 malam uji dengan 130 kejadian, kedua model memilih 64 malam dan menangkap 25 kejadian. B menemukan 9 kejadian tambahan dan kehilangan 9 lainnya. Delta 0 per 100 pilihan; interval bootstrap 95% −11,11 sampai +9,38. Ini bukan bukti kesetaraan model. |
| Pada sore dengan suhu hampir sama, seberapa sering urutan malam benar? | Dari 54 pasangan yang tidak memakai ulang tanggal, A benar 70,37%, B 66,67%. Pemilihan pasangan hanya memakai prediktor. Hasil deskriptif ini tidak menunjukkan keunggulan B dan tidak memiliki interval inferensial pasangan tersendiri. |
| Bisakah aturan beku dipakai sore demi sore? | Simulasi retrospektif dapat dihitung. Pada 653 malam terverifikasi, A memberi 42 sinyal: 24 benar dan 18 keliru; B memberi 63: 33 benar dan 30 keliru. Kejadian terlewat turun dari 106 ke 97. Pada 687 tanggal dengan input lengkap, sinyal total A/B adalah 43/66, termasuk 1/3 yang targetnya tidak bisa diverifikasi. Latensi laporan belum diketahui, sehingga kelayakan operasional belum terbukti. |
| Apakah manfaat terlihat menjelang subuh? | Pada target THI pukul 03.00–05.00, delta utama juga 0; interval 95% −8,96 sampai +10,61 per 100 pilihan. Belum ada manfaat yang terpisah jelas dari ketidakpastian. |
| Apakah pola sama muncul di Surabaya? | Belum dapat dijawab. Seri Juanda yang diaudit tidak memenuhi tujuh tahun berurutan dengan kelengkapan yang disyaratkan. Hasil cakupan tidak boleh diperlakukan sebagai hasil prediksi. |
| Sejak jam berapa informasi berguna? | Pada 652 tanggal bersama, perubahan jumlah kejadian tertangkap B−A adalah −3 pada 12.00, +1 pada 14.00, +1 pada 16.00. Analisis deskriptif tanpa interval khusus ini belum menentukan jam pertama manfaat. Hasil 16.00 berbeda dari uji utama karena satu tanggal dikeluarkan oleh persyaratan input bersama lintas jam. |

## Performa dan kontribusi

| Metrik uji | A | B |
|---|---|---|
| Brier score, lebih rendah lebih baik | 0,13960 | 0,13500 |
| Average Precision | 0,45484 | 0,45463 |
| PR-AUC trapezoid | 0,45093 | 0,45070 |
| ROC-AUC | 0,78422 | 0,78753 |
| Precision pada jatah tetap | 39,06% | 39,06% |
| Recall pada jatah tetap | 19,23% | 19,23% |

Brier B sedikit lebih rendah tidak membuktikan manfaat pemilihan kejadian. Seluruh interval sensitivitas yang dihitung mencakup nol. Bootstrap memakai 2.000 replikasi blok kalender berpasangan dengan model tetap; ketidakpastian pelatihan ulang tidak tercakup.

Kontribusi penelitian adalah benchmark tambahan informasi yang dapat ditelusuri per tanggal, dengan kapasitas sama, evaluasi kronologis, pertukaran kejadian dan alarm keliru yang dilaporkan bersama. Prioritas dunia belum dibuktikan. Temuan untuk publik: tambahan informasi dapat mengganti malam mana yang ditemukan tanpa menambah jumlah temuan bersih; lebih banyak sinyal juga membawa lebih banyak kesalahan.

Sumber: tables/primary.json, tables/dawn.json, tables/lead_time.json, ../dashboard_data/pairs.json. Laporan utama: FINAL_RESEARCH_REPORT.md. Metode dan batas: ../docs/RESEARCH_PROTOCOL.md dan LIMITATIONS.md.
