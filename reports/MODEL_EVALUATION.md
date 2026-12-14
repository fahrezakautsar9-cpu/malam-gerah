# Evaluasi model

Pada 653 malam uji di Soekarno–Hatta (2024–2025), kedua model memilih 64 malam dan masing-masing menemukan 25 dari 130 kejadian gerah. Tambahan titik embun menemukan 9 kejadian baru, tetapi kehilangan 9 kejadian lain. Selisih bersih 0 malam.

| model | n | prevalence | brier | average_precision | pr_auc_trapezoid | roc_auc |
| --- | --- | --- | --- | --- | --- | --- |
| A | 653.0 | 0.19908 | 0.1396 | 0.45484 | 0.45093 | 0.78422 |
| B | 653.0 | 0.19908 | 0.135 | 0.45463 | 0.4507 | 0.78753 |

| tahun | N | gerah | K | TP_A | TP_B | net |
| --- | --- | --- | --- | --- | --- | --- |
| 2024 | 316 | 100 | 31 | 19 | 20 | 1 |
| 2025 | 337 | 30 | 33 | 6 | 5 | -1 |

Pada simulasi sore di tanggal yang bisa diverifikasi, A menghasilkan 42 sinyal, 24 benar dan 18 keliru. B menghasilkan 63 sinyal, 33 benar dan 30 keliru. B menemukan 9 kejadian tambahan bersama 12 alarm keliru tambahan.

Metrik PR-AUC memakai integrasi trapezoid kurva precision-recall. Average Precision dilaporkan terpisah. ROC-AUC bersifat tambahan. Skor probabilitas mentah diperiksa pada kurva kalibrasi, tanpa koreksi berbasis data uji.

Seluruh konfigurasi, ambang dan rincian tersimpan dalam tables/primary.json serta dashboard_data/checks.json.
