# Malam Gerah · Hasil penelitian eksploratif

## 1. Executive Summary

Pada 653 malam uji di Soekarno–Hatta (2024–2025), kedua model memilih 64 malam dan masing-masing menemukan 25 dari 130 kejadian gerah. Tambahan titik embun menemukan 9 kejadian baru, tetapi kehilangan 9 kejadian lain. Selisih bersih 0 malam.

Selisih per 100 pilihan adalah 0.00, dengan interval bootstrap 95% [-11.11, 9.38]. Data belum menentukan arah manfaat. Interval masih kompatibel dengan kerugian maupun manfaat yang berarti menurut batas kerja ±5.

## 2. Abstract

Benchmark eksploratif tambahan informasi Td sore menggunakan observasi GHCNh. Dua regresi logistik dinilai pada tahun terpisah secara kronologis. Pada simulasi sore di tanggal yang bisa diverifikasi, A menghasilkan 42 sinyal, 24 benar dan 18 keliru. B menghasilkan 63 sinyal, 33 benar dan 30 keliru. B menemukan 9 kejadian tambahan bersama 12 alarm keliru tambahan.

## 3. Background

Kelembapan dan panas malam telah banyak dikaji. Penelitian ini menilai nilai tambah satu informasi pada keputusan yang terukur.

## 4. Research Questions

Pertanyaan utama adalah tambahan malam gerah yang tertangkap pada jatah sama. Pertanyaan sekunder mencakup pasangan sore, dini hari, waktu keputusan dan kompleksitas model.

## 5. Literature Review

Lihat ../docs/LITERATURE_REVIEW.md dan metadata pencarian yang tersimpan.

## 6. Research Contribution

Benchmark transparan yang mempertahankan tanggal, kapasitas dan evaluasi berpasangan serta mengungkap pertukaran kejadian.

## 7. Dataset and Data Quality

Soekarno–Hatta 2019–2025. 1328 sampel pelatihan berpasangan, 325 tanggal validasi dengan masukan lengkap, dan 653 malam uji terverifikasi. Lihat DATA_QUALITY_REPORT.md.

## 8. Methodology

THI tiap jam diagregasi 22.00–05.00. P90 bulanan dibekukan dari 2019–2022. Validasi 2023, uji 2024–2025. Regresi logistik C=1 dan standardisasi latih. Model A menggunakan musim, THI malam sebelumnya dan suhu sore, B menambahkan Td sore. Bootstrap blok berpasangan 2.000 replikasi.

## 9. Exploratory Data Analysis

Korelasi lag satu THI malam pada data latih 0.423. Lihat EDA_REPORT.md.

## 10. Statistical Findings

Selisih per 100 pilihan adalah 0.00, dengan interval bootstrap 95% [-11.11, 9.38]. Data belum menentukan arah manfaat. Interval masih kompatibel dengan kerugian maupun manfaat yang berarti menurut batas kerja ±5.

| analisis | N | delta | CI_bawah | CI_atas |
| --- | --- | --- | --- | --- |
| primary | 653 | 0.0 | -11.111 | 9.375 |
| p95 | 653 | 1.562 | -7.816 | 12.121 |
| dawn | 667 | 0.0 | -8.955 | 10.606 |
| temperature | 653 | -4.688 | -10.61 | 5.801 |
| six_hours | 711 | -2.817 | -12.676 | 7.377 |
| relative_humidity | 653 | -1.562 | -10.938 | 7.812 |
| tree | 653 | 1.562 | -7.812 | 14.062 |

## 11. Model Performance

| model | n | prevalence | brier | average_precision | pr_auc_trapezoid | roc_auc |
| --- | --- | --- | --- | --- | --- | --- |
| A | 653.0 | 0.19908 | 0.1396 | 0.45484 | 0.45093 | 0.78422 |
| B | 653.0 | 0.19908 | 0.135 | 0.45463 | 0.4507 | 0.78753 |

| tahun | N | gerah | K | TP_A | TP_B | net |
| --- | --- | --- | --- | --- | --- | --- |
| 2024 | 316 | 100 | 31 | 19 | 20 | 1 |
| 2025 | 337 | 30 | 33 | 6 | 5 | -1 |

## 12. Model Explainability

Koefisien dan odds ratio per satu simpangan baku latih tersedia di tables/logistic_coefficients.csv. Interpretasi bersifat kondisional dan dipengaruhi korelasi prediktor. Perubahan pilihan per tanggal tersedia di dashboard_data/nights.csv.

## 13. Robustness Analysis

P95, dini hari, suhu tanpa kelembapan, kelengkapan longgar, RH sore dan model pohon sudah dihitung. Semua interval delta pada analisis tersebut mencakup nol. Analisis waktu keputusan memakai tanggal bersama dan tersimpan pada tables/lead_time.json.

## 14. Failure Analysis

B menambahkan 9 dan kehilangan 9 kejadian. 96 kejadian dilewatkan keduanya pada jatah 10%. Kegagalan juga diperlihatkan pada contoh tanggal, tanpa memilih hanya contoh keberhasilan.

## 15. Geographic Replication

Juanda gagal kelayakan seri panjang. Tidak ada estimasi transfer atau manfaat prediktif Surabaya yang dilaporkan.

## 16. Discussion

Pada simulasi sore di tanggal yang bisa diverifikasi, A menghasilkan 42 sinyal, 24 benar dan 18 keliru. B menghasilkan 63 sinyal, 33 benar dan 30 keliru. B menemukan 9 kejadian tambahan bersama 12 alarm keliru tambahan.

Pada 54 pasangan sore, ketepatan urutan A 70.4%, B 66.7%. Subset pasangan dapat berbeda dari tujuan memilih kejadian ekstrem pada seluruh tanggal.

## 17. Practical Implications

Nilai informasi perlu dilihat bersama kapasitas sinyal dan jumlah kesalahan. Penambahan kejadian yang tertangkap dalam simulasi sore dibarengi tambahan alarm keliru. Penerapan memerlukan biaya kesalahan, latensi observasi dan validasi prospektif.

## 18. Limitations

Studi eksploratif satu stasiun bandara dengan tujuh tahun data dan dua tahun uji. Kondisi di dalam rumah, kualitas tidur dan dampak kesehatan tidak diukur. Waktu penerimaan laporan, riwayat instrumen lengkap dan homogenitas lingkungan belum terverifikasi. Data hilang dapat menimbulkan bias seleksi. Hasil Surabaya belum dapat direplikasi karena kelengkapan tidak memenuhi protokol. Model menggunakan observasi yang telah melalui pengolahan retrospektif NOAA.

## 19. Conclusion

Pada 653 malam uji di Soekarno–Hatta (2024–2025), kedua model memilih 64 malam dan masing-masing menemukan 25 dari 130 kejadian gerah. Tambahan titik embun menemukan 9 kejadian baru, tetapi kehilangan 9 kejadian lain. Selisih bersih 0 malam.

Selisih per 100 pilihan adalah 0.00, dengan interval bootstrap 95% [-11.11, 9.38]. Data belum menentukan arah manfaat. Interval masih kompatibel dengan kerugian maupun manfaat yang berarti menurut batas kerja ±5.

## 20. References

Rujukan dan tautan tersimpan di ../docs/LITERATURE_REVIEW.md. Data NOAA GHCNh https://doi.org/10.25921/jp3d-3v19. Protokol dan rumus terdapat di ../docs/RESEARCH_PROTOCOL.md.
