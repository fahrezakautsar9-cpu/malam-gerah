# Ketidakpastian dan ketahanan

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

Blok bergerak 14 hari kalender, 2.000 replikasi berpasangan. Kalender kosong dipertahankan, K dihitung ulang. Sensitivitas 7/28 hari dan jatah 5/20% tersedia di tables/primary.json. Tidak ada koreksi pengujian ganda untuk analisis eksploratif.

Interval untuk perbedaan alarm keliru per 100 malam dan kejadian terlewat per 100 malam tersimpan pada bootstrap.daily_fp_difference_ci95 dan daily_fn_difference_ci95. Skor di luar kapasitas utama bukan dasar untuk mengganti kesimpulan utama.
