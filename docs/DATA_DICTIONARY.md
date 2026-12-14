# Kamus data

Sumber observasi adalah GHCNh Parquet. Suhu pada kolom temperature dan dew_point_temperature sudah dalam °C. Waktu DATE pada sumber adalah UTC. time dan time_12/14/16 menggunakan Asia/Jakarta dengan +07:00.

| Kolom | Definisi |
|---|---|
| station | ID GHCNh asli, tanpa penggabungan lintas ID |
| date | Tanggal sore lokal D, awal malam yang diprediksi |
| night_id | Gabungan station dan tanggal D |
| n_hours, n_dawn | Jumlah jam sasaran yang lolos mutu pada 22–05 dan 03–05 |
| thi | Rerata indeks per jam yang tersedia, gunakan target_strict untuk definisi utama |
| target_strict, target_relaxed | Rerata THI ketika memenuhi 8/8 atau 6/8 plus minimal 2 jam dini hari |
| previous_strict, previous_relaxed | Nilai target pada tanggal D−1 tepat, celah kalender tetap kosong |
| dawn_thi | Rerata THI dini hari, target sensitivitas mensyaratkan n_dawn=3 |
| night_temperature | Rerata suhu malam pada jam yang tersedia |
| t_12/14/16, td_12/14/16 | Suhu dan titik embun pada laporan berpasangan terakhir dalam 30 menit sebelum batas waktu |
| t_only_12/14/16 | Suhu valid terakhir, dipakai untuk audit cakupan A jika Td tidak tersedia |
| time_12/14/16 | Waktu observasi aktual dari pasangan terpilih |
| threshold | P90/P95 bulan kalender D, dihitung hanya dari target lengkap periode latih |
| y | 1 bila target > threshold, 0 bila tidak, kosong jika target tidak lengkap |
| score_A, score_B | Probabilitas mentah model, 0–1, kualitas kalibrasi dilaporkan terpisah |
| signal_A, signal_B | Sinyal menggunakan ambang P90 skor validasi yang dibekukan. Kosong bila masukan tidak lengkap |
| chosen_A_5/10/20, chosen_B_5/10/20 | Pilihan berdasarkan peringkat seluruh tahun pada jatah terkait. Kosong bila evaluasi pasangan tidak tersedia |
| rank_A, rank_B | Posisi 1-based dalam tanggal valid tahun yang sama, seri dipecah dengan hash deterministik |
| reason | Alasan pertama tanggal tidak lolos pasangan utama, atau eligible |
| temperature_* / dew_point_temperature_* | Asal, bendera mutu dan tipe laporan sumber NOAA |

THI = 0,8T + RH×T/500. RH dihitung dari rasio tekanan uap jenuh pada Td dan T sesuai protokol. target_* memakai satuan poin THI dengan skala temperatur. Null berarti tidak tersedia atau tidak terdefinisi, tidak sama dengan nol.

JSON summary menyimpan hasil agregat utama. A/B memuat n, events, selections, tp, fp, fn, tn, precision dan recall. delta adalah 100×(tp_B−tp_A)/selections pada kapasitas sama. Extra/lost menghitung kejadian hanya ditemukan B/A. Bootstrap menyimpan batas interval 95% dan jumlah replikasi. Daily menggunakan jumlah sinyal model masing-masing.

calibration.json berisi array A/B dengan bin (0-based), n, predicted, observed, lower_bound, upper_bound. Batas kelompok berasal hanya dari kuantil skor validasi dengan input bersama; metadata.closure menetapkan interval (lower_bound, upper_bound]. Null pada lower_bound berarti negatif tak terhingga, null pada upper_bound berarti positif tak terhingga. Label tampilan probabilitas dapat memakai 0–100%, tetapi aturan keanggotaan tetap mengikuti batas asli. Jumlah kelompok dapat lebih kecil dari lima jika kuantil identik.
