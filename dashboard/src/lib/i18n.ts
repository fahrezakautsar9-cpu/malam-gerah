import type { Lang, ScopeId, WorkbenchTab } from '../types/research';

export interface PredictorMeta {
  label: string;
  unit: string;
  group: 'base' | 'thermal' | 'weather';
  description: string;
}

export interface LiteratureRef {
  id: string;
  title: string;
  authorsYear: string;
  scope: string;
  relevance: string;
  limitation: string;
  url: string;
}

export interface ChapterCopy {
  number: string;
  kicker: string;
  title: string;
  summary: string;
  callout: string;
  bullets: string[];
}

export interface I18nCopy {
  brand: {
    studio: string;
    title: string;
    subtitle: string;
    stationLabel: string;
    historicalBadge: string;
    historicalTooltip: string;
  };
  nav: {
    modeLabel: string;
    monograph: string;
    workbench: string;
    langLabel: string;
    themeLabel: string;
    light: string;
    dark: string;
    skipToContent: string;
    infoLabel: string;
    dockLabel: string;
    dock: {
      monograph: string;
      explorer: string;
      evaluation: string;
      predictors: string;
      audit: string;
    };
  };
  scopeRibbon: {
    label: string;
    nonAdditivity: string;
    strictAlert: string;
    switchToSensitivity: string;
    scopes: Record<
      ScopeId,
      {
        name: string;
        shortCount: string;
        compactLabel: string;
        cleanShortCount: string;
        evidenceBadge: string;
        detailNote: string;
      }
    >;
  };
  chartChrome: {
    sourcePrefix: string;
    showTable: string;
    hideTable: string;
    tableAriaPrefix: string;
    noData: string;
  };
  caveats: {
    heading: string;
    historicalOnly: string;
    outdoorOnly: string;
    nonAdditiveScopes: string;
    monthFilterRule: string;
    nonCausalRidge: string;
  };
  monograph: {
    heroEyebrow: string;
    heroQuestion: string;
    heroLead: string;
    openWorkbenchCta: string;
    inspectCaseOct1: string;
    inspectCaseMay15: string;
    chapters: ChapterCopy[];
  };
  workbench: {
    tabs: Record<WorkbenchTab, { label: string; description: string }>;
    filters: {
      monthAll: string;
      monthLabel: string;
      outcomeLabel: string;
      outcomeAll: string;
      outcomeOnset: string;
      outcomeVerifiedNonOnset: string;
      outcomeAfterHot: string;
      outcomeUnverified: string;
      outcomeMissingInputs: string;
      disagreementOnly: string;
      budgetLabel: string;
      blockDaysLabel: string;
      monthFilterWarning: string;
    };
    columns: {
      date: string;
      status: string;
      previousThi: string;
      afternoonT: string;
      afternoonTd: string;
      targetThi: string;
      thresholdThi: string;
      nHours: string;
      logisticScore: string;
      ridgeScore: string;
      signals: string;
      picks: string;
    };
  };
  inspector: {
    titlePrefix: string;
    closeAria: string;
    copyLink: string;
    copiedLink: string;
    decisionContextHeading: string;
    priorNightLabel: string;
    priorThresholdLabel: string;
    priorMarginLabel: string;
    afternoonObsLabel: string;
    nightTargetLabel: string;
    nightThresholdLabel: string;
    completenessLabel: string;
    slotsUnit: string;
    curveHeading: string;
    curveSubtitle: string;
    missingSlotsWarning: string;
    noHourlyRows: string;
    hourSlotCol: string;
    tempCol: string;
    dewPointCol: string;
    thiCol: string;
    reportTypeCol: string;
    modelsHeading: string;
    probabilityScaleNote: string;
    persistenceNote: string;
    dailySignalLabel: string;
    dailyCutoffLabel: string;
    budgetPicksLabel: string;
    signalTriggered: string;
    signalSilent: string;
    pickedLabel: string;
    notPickedLabel: string;
    statuses: {
      onset: string;
      verifiedOrdinary: string;
      afterHotNight: string;
      unverifiedTarget: string;
      missingInputs: string;
    };
  };
  predictors: Record<string, PredictorMeta>;
  literature: LiteratureRef[];
}

export const COPY: Record<Lang, I18nCopy> = {
  id: {
    brand: {
      studio: 'THE ARICH RESEARCH',
      title: 'Malam Gerah',
      subtitle: 'Studi Perbandingan Dua Pendekatan Estimasi Awal Episode Gerah · Soekarno–Hatta',
      stationLabel: 'Stasiun IDU096749-1 · Soekarno–Hatta, Tangerang',
      historicalBadge: 'Riset Historis · Bukan Prakiraan Langsung',
      historicalTooltip:
        'Evaluasi retrospektif arsip NOAA GHCNh Jan–Nov 2026 pada waktu observasi 16.00 WIB; tidak ada bukti latensi pengiriman untuk operasional langsung.',
    },
    nav: {
      modeLabel: 'Mode tampilan',
      monograph: 'Monograf',
      workbench: 'Workbench',
      langLabel: 'Bahasa',
      themeLabel: 'Tema tampilan',
      light: 'Terang',
      dark: 'Gelap',
      skipToContent: 'Langsung ke konten utama',
      infoLabel: 'Catatan metodologi dan cakupan data',
      dockLabel: 'Navigasi cepat seluler',
      dock: {
        monograph: 'Monograf',
        explorer: '334 Malam',
        evaluation: 'Evaluasi',
        predictors: 'Prediktor',
        audit: 'Audit',
      },
    },
    scopeRibbon: {
      label: 'Cakupan Evaluasi',
      nonAdditivity: 'Dua cakupan beririsan (Jan–Nov 2026) · tidak boleh dijumlahkan.',
      strictAlert: 'Uji Utama Ketat · 60 malam, 1 awal episode — bukti terbatas',
      switchToSensitivity: 'Lihat Sensitivitas 413',
      scopes: {
        sensitivity: {
          name: 'Sensitivitas 413',
          shortCount: '180 malam · 40 awal episode',
          compactLabel: 'Sensitivitas · 180',
          cleanShortCount: 'Sensitivitas · 180 malam',
          evidenceBadge: 'Sensitivitas Sumber Pasca-Hoc',
          detailNote:
            'Menyertakan laporan METAR FM15/FM16 kode sumber 413 berkolom mutu kosong sejak 27 Maret 2026 setelah pemeriksaan kewajaran tambahan.',
        },
        strict: {
          name: 'Uji Utama Ketat',
          shortCount: '60 malam · 1 awal episode',
          compactLabel: 'Ketat · 60',
          cleanShortCount: 'Ketat · 60 malam',
          evidenceBadge: 'Bukti Terbatas (< 50 kejadian)',
          detailNote:
            'Menggunakan aturan bendera mutu baik eksplisit yang dikunci sejak awal; terhenti pada akhir Maret akibat perubahan pengkodean sumber.',
        },
      },
    },
    chartChrome: {
      sourcePrefix: 'Sumber',
      showTable: 'Lihat tabel data',
      hideTable: 'Sembunyikan tabel data',
      tableAriaPrefix: 'Tabel data aksesibel untuk',
      noData: 'Data tidak tersedia pada cakupan ini.',
    },
    caveats: {
      heading: 'Batas Interpretasi Penelitian',
      historicalOnly:
        'Penelitian historis menurut waktu pengamatan pukul 16.00 WIB (1 Jan–30 Nov 2026); waktu kedatangan laporan langsung tidak tersedia.',
      outdoorOnly:
        'Mengukur indeks suhu–kelembapan (THI = 0,8T + RH×T/500) luar ruang di satu stasiun bandara; tidak mengukur suhu dalam ruang, kenyamanan tidur, atau kesehatan.',
      nonAdditiveScopes:
        'Jalur Uji Utama Ketat (60 malam) merupakan bagian dari jalur Sensitivitas 413 (180 malam); jangan menjumlahkan angka keduanya.',
      monthFilterRule:
        'Filter bulan hanya menyaring tampilan tanggal; peringkat jatah pilihan tetap (5/10/20%) selalu dihitung pada satu periode penuh secara retrospektif.',
      nonCausalRidge:
        'Prediktor cuaca lokal saling berkorelasi sehingga bobot Regresi Ridge terstandar tidak boleh ditafsirkan sebagai pengaruh sebab-akibat.',
    },
    monograph: {
      heroEyebrow: 'Monograf Riset Iklim Lokal · Stasiun Soekarno–Hatta',
      heroQuestion:
        'Pukul empat sore, setelah malam yang biasa saja, seberapa baik kita bisa mengenali bahwa malam ini akan menjadi awal episode gerah?',
      heroLead:
        'Studi ini membandingkan dua cara mengestimasi risiko awal episode gerah pada tanggal yang sama: Regresi Logistik L2 yang langsung memodelkan peluang malam gerah, dan Regresi Ridge THI yang memperkirakan rata-rata indeks panas lembap malam dari 37 prediktor lokal sebelum mengonversi jaraknya terhadap ambang bulanan menjadi peluang terkalibrasi.',
      openWorkbenchCta: 'Buka Workbench Analitik',
      inspectCaseOct1: 'Inspeksi 1 Okt 2026',
      inspectCaseMay15: 'Inspeksi 15 Mei 2026',
      chapters: [
        {
          number: '01',
          kicker: 'Pertanyaan & Perubahan Sumber 2026',
          title: 'Ketika Aliran Mutu Stasiun Berubah pada 27 Maret',
          summary:
            'Uji utama dengan aturan mutu eksplisit hanya menyisakan 60 malam terverifikasi dan satu awal episode karena laporan stasiun beralih ke kode sumber 413 dengan kolom mutu kosong sejak 27 Maret 2026 pukul 08.00 WIB. Jalur sensitivitas pasca-hoc menerima laporan FM15/FM16 kode 413 dengan batas kewajaran terpisah dan menghasilkan 180 malam terverifikasi serta 40 awal episode.',
          callout:
            'Pada satu-satunya awal episode di uji utama ketat (21 Februari 2026), Regresi Ridge THI memasukkannya ke enam peringkat teratas (jatah 10%), namun kedua pendekatan berada di bawah ambang sinyal harian sore.',
          bullets: [
            'Awal episode: rata-rata THI 8 jam (22.00–05.00 WIB) melampaui persentil ke-90 bulan itu (basis 2019–2022) setelah satu malam sebelumnya yang lengkap dan tidak melewati ambangnya.',
            'Imputasi median latih dipakai untuk tekanan dan jarak pandang yang hilang sejak April pada jalur sensitivitas.',
            'Kedua cakupan beririsan pada Januari–Maret 2026 dan selalu dilaporkan terpisah.',
          ],
        },
        {
          number: '02',
          kicker: 'Evaluasi Probabilitas & Jatah Tetap',
          title: 'Kalibrasi Probabilitas Membaik, Hasil Jatah 10% Berimbang',
          summary:
            'Pada 180 malam jalur Sensitivitas 413, Regresi Ridge THI menurunkan kesalahan probabilitas (Brier 0,1115 vs 0,1373, selisih −0,0258 dengan interval bootstrap 95% −0,0419 hingga −0,0094) dan menaikkan ROC-AUC (0,905 vs 0,864) serta Average Precision (0,691 vs 0,644). Namun pada jatah tetap 10% (18 pilihan), kedua metode sama-sama menemukan 12 dari 40 awal episode.',
          callout:
            'Masing-masing menangkap 9 kejadian yang sama, plus 3 kejadian unik untuk Regresi Ridge THI dan 3 kejadian unik untuk Regresi Logistik L2 — selisih bersih 0 per 100 pilihan (interval 95% blok 14 hari: −20,0 hingga +27,8).',
          bullets: [
            'Rata-rata prediksi Regresi Ridge THI (17,8%) dan Regresi Logistik L2 (13,1%) masih di bawah frekuensi aktual awal episode (22,2%).',
            'Pada jatah 5% (9 pilihan): 7 temuan untuk Ridge THI vs 6 untuk Logistik L2; pada jatah 20% (36 pilihan): keduanya sama-sama 23 temuan.',
            'Pada periode April–November setelah pergantian sumber (117 malam, 39 kejadian), Ridge THI menangkap 9/11 pilihan vs 8/11 untuk Logistik L2.',
          ],
        },
        {
          number: '03',
          kicker: 'Simulasi Keputusan Harian Pukul 16.00 WIB',
          title: 'Pertukaran Temuan Tambahan dan Alarm Keliru',
          summary:
            'Jika keputusan dibuat setiap sore saat skor melampaui P90 prediksi validasi maju 2023–2025 (ambang 0,40056 untuk Ridge THI dan 0,28085 untuk Logistik L2), Regresi Ridge THI memicu 32 sinyal terverifikasi (20 tepat, 12 alarm keliru, 20 terlewat) dibanding 22 sinyal pada Regresi Logistik L2 (14 tepat, 8 alarm keliru, 26 terlewat).',
          callout:
            'Sepuluh sinyal tambahan terdiri dari 6 temuan benar bersih dan 4 alarm keliru tambahan. Contoh 1 Oktober 2026 dan 15 Mei 2026 memperlihatkan bagaimana kedua metode bisa unggul pada malam yang berbeda.',
          bullets: [
            '1 Oktober 2026 (awal episode aktual: THI 26,14 vs ambang 25,57): Ridge THI memberi sinyal (0,590) sedangkan Logistik L2 tetap di bawah ambang (0,268).',
            '15 Mei 2026 (awal episode aktual: THI 26,52 vs ambang 26,42): Logistik L2 memberi sinyal (0,298) sedangkan Ridge THI melewatkannya (0,246).',
            'Interval bootstrap 95% selisih alarm keliru per 100 malam (−1,61 hingga +6,63) dan kejadian terlewat (−7,87 hingga 0) menunjukkan pertukaran bergantung pada bobot biaya keputusan.',
          ],
        },
        {
          number: '04',
          kicker: 'Seleksi Kandidat & 37 Prediktor Lokal',
          title: 'Mengapa Regresi Ridge THI Terpilih di Validasi Maju',
          summary:
            'Sebanyak 27 kandidat dievaluasi memakai validasi maju 2023–2025 (747 malam, 112 kejadian) tanpa mengintip data 2026. Regresi Ridge dengan regularisasi 75 dan 37 prediktor lokal Soekarno–Hatta meraih skor seleksi gabungan tertinggi (0,448) dengan 32 temuan pada 73 pilihan, sebelum dilatih ulang penuh pada 1.933 malam (218 awal episode) tahun 2019–2025.',
          callout:
            'Tiga koefisien terstandar terbesar berasal dari titik embun pukul 16.00 WIB (+0,137 THI/SD), komponen angin timur–barat sore (−0,128 THI/SD), dan THI pukul 16.00 WIB (+0,095 THI/SD).',
          bullets: [
            'Observasi Halim diuji dalam kelompok prediktor regional, tetapi tidak mengalahkan konfigurasi stasiun lokal tunggal.',
            'Riwayat margin THI 7 hari dan 21 hari, perubahan titik embun 2 jam (14.00–16.00), serta penanda badai melengkapi sinyal sinoptik lokal.',
            'Kalibrasi logistik monoton memperbaiki keandalan probabilitas memakai prediksi validasi maju sebelum mengunci seluruh parameter.',
          ],
        },
        {
          number: '05',
          kicker: 'Diagnostik Alokasi & Keputusan Riset',
          title: 'Sebagian Besar Lonjakan Temuan Awal Berasal dari Pemfokusan Target',
          summary:
            'Ketika peringkat seluruh malam dari Regresi Logistik L2 dibandingkan pada 281 malam lengkap jalur sensitivitas (28 pilihan, 105 malam gerah total), pendekatan seluruh malam menangkap 25 malam gerah (6 awal episode dan 19 lanjutan). Mengalihkan seluruh 28 pilihan ke malam berisiko awal episode saja menaikkan awal episode tertangkap menjadi 20 (Logistik L2) dan 17 (Ridge THI), namun mengorbankan seluruh malam lanjutan.',
          callout:
            'Strategi gabungan — menjaga 19 slot kelanjutan episode sambil menata ulang sisa slot untuk kandidat awal episode — menangkap 24 malam gerah (19 lanjutan + 5 awal). Keputusan riset: pertahankan kedua metode berdampingan.',
          bullets: [
            'Pada data pengembangan 2024–2025 (64 pilihan), pemfokusan ke tanggal setelah malam biasa menaikkan temuan awal episode Logistik L2 dari 7 menjadi 23.',
            'Bukti 2026 masih belum cukup untuk menetapkan pemenang operasional tanpa seri uji baru dengan mutu sumber yang konsisten.',
            'Setiap skor dan metrik harus selalu dibaca bersama cakupan, jumlah pilihan, dan pertukaran alarm keliru.',
          ],
        },
      ],
    },
    workbench: {
      tabs: {
        explorer: {
          label: 'Penjelajah Malam',
          description:
            'Kalender lengkap 334 tanggal keputusan sore (Jan–Nov 2026), penyaring kasus selisih model, dan akses langsung ke Night Inspector.',
        },
        evaluation: {
          label: 'Evaluasi & Bootstrap',
          description:
            'Perbandingan terpadu jatah tetap (5/10/20%), simulasi sinyal harian 16.00 WIB, alokasi semua malam, dan interval bootstrap blok (7/14/28 hari).',
        },
        predictors: {
          label: 'Prediktor & Kalibrasi',
          description:
            'Koefisien terstandar 37 prediktor Regresi Ridge THI, kurva kalibrasi probabilitas per kelompok skor, dan validasi maju 2023–2025.',
        },
        audit: {
          label: 'Audit Sumber & Verifikasi',
          description:
            'Transisi sumber NOAA GHCNh (223 ke 413), kelengkapan bulanan, perbandingan April–November, serta 28 pemeriksaan integritas kriptografis.',
        },
      },
      filters: {
        monthAll: 'Semua bulan (Jan–Nov)',
        monthLabel: 'Bulan',
        outcomeLabel: 'Status Malam',
        outcomeAll: 'Semua tanggal (334)',
        outcomeOnset: 'Awal episode aktual',
        outcomeVerifiedNonOnset: 'Biasa terverifikasi',
        outcomeAfterHot: 'Setelah malam gerah',
        outcomeUnverified: 'Target belum lengkap',
        outcomeMissingInputs: 'Masukan sore/D−1 hilang',
        disagreementOnly: 'Hanya perbedaan sinyal/pilihan',
        budgetLabel: 'Jatah Pilihan Tetap',
        blockDaysLabel: 'Blok Bootstrap',
        monthFilterWarning:
          'Penyaringan bulan tidak menghitung ulang peringkat jatah 5/10/20% periode penuh.',
      },
      columns: {
        date: 'Tanggal Sore',
        status: 'Status',
        previousThi: 'THI D−1',
        afternoonT: 'T 16.00',
        afternoonTd: 'Td 16.00',
        targetThi: 'THI Malam',
        thresholdThi: 'Ambang P90',
        nHours: 'Slot',
        logisticScore: 'Logistik L2',
        ridgeScore: 'Ridge THI',
        signals: 'Sinyal 16.00',
        picks: 'Jatah 10%',
      },
    },
    inspector: {
      titlePrefix: 'Inspeksi Malam',
      closeAria: 'Tutup panel inspeksi malam',
      copyLink: 'Salin tautan malam',
      copiedLink: 'Tersalin!',
      decisionContextHeading: 'Konteks Keputusan Pukul 16.00 WIB',
      priorNightLabel: 'THI Malam D−1',
      priorThresholdLabel: 'Ambang D−1',
      priorMarginLabel: 'Margin D−1',
      afternoonObsLabel: 'Observasi Sore',
      nightTargetLabel: 'THI Aktual Malam D',
      nightThresholdLabel: 'Ambang Bulan D',
      completenessLabel: 'Kelengkapan Malam',
      slotsUnit: 'dari 8 slot',
      curveHeading: 'Kurva THI Per Jam (22.00–05.00 WIB)',
      curveSubtitle:
        'Slot yang hilang ditampilkan sebagai celah terbuka dan tidak pernah diinterpolasi.',
      missingSlotsWarning:
        'Malam ini memiliki kurang dari 8 slot jam valid sehingga rata-rata THI malam (target) bernilai kosong dan tidak dijadikan label negatif.',
      noHourlyRows: 'Tidak ada pengamatan jam malam yang lolos pemeriksaan mutu pada tanggal ini.',
      hourSlotCol: 'Slot WIB',
      tempCol: 'Suhu (°C)',
      dewPointCol: 'Titik Embun (°C)',
      thiCol: 'THI',
      reportTypeCol: 'Tipe',
      modelsHeading: 'Skor Historis, Sinyal Harian & Pilihan Jatah',
      probabilityScaleNote:
        'Skor historis skala 0–1 (penanda garis vertikal menunjukkan ambang sinyal harian P90 validasi maju masing-masing model).',
      persistenceNote:
        'Persistensi THI dinyatakan dalam poin margin indeks (THI D−1 dikurangi ambang D−1), bukan probabilitas.',
      dailySignalLabel: 'Sinyal 16.00',
      dailyCutoffLabel: 'Ambang sinyal',
      budgetPicksLabel: 'Jatah retrospektif',
      signalTriggered: 'Sinyal Aktif',
      signalSilent: 'Tidak Sinyal',
      pickedLabel: 'Terpilih',
      notPickedLabel: 'Tidak',
      statuses: {
        onset: 'Awal Episode Aktual',
        verifiedOrdinary: 'Malam Biasa Terverifikasi',
        afterHotNight: 'Setelah Malam Gerah (Di Luar Sasaran)',
        unverifiedTarget: 'Layak · Target Belum Lengkap',
        missingInputs: 'Masukan Wajib Tidak Lengkap',
      },
    },
    predictors: {
      afternoon_td: {
        label: 'Titik embun 16.00 WIB',
        unit: '°C',
        group: 'base',
        description: 'Pengamatan titik embun terakhir pada jendela 15.30–16.00 WIB.',
      },
      east: {
        label: 'Angin timur–barat sore',
        unit: 'm/s',
        group: 'weather',
        description: 'Rata-rata komponen zonal angin (arah dari timur bernilai negatif) pukul 14.00–16.00 WIB.',
      },
      heat_16: {
        label: 'THI 16.00 WIB',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Indeks suhu–kelembapan (0,8T + RH×T/500) pada pengamatan pukul 16.00 WIB.',
      },
      afternoon_t: {
        label: 'Suhu udara 16.00 WIB',
        unit: '°C',
        group: 'base',
        description: 'Pengamatan suhu udara terakhir pada jendela 15.30–16.00 WIB.',
      },
      sin_month: {
        label: 'Sinus musiman bulan',
        unit: 'rad',
        group: 'base',
        description: 'Penyandian siklik bulan kalender sin(2π × bulan / 12).',
      },
      previous_td: {
        label: 'Titik embun malam D−1',
        unit: '°C',
        group: 'thermal',
        description: 'Rata-rata titik embun selama 8 slot malam sebelumnya (22.00–05.00 WIB).',
      },
      td_16_14: {
        label: 'Perubahan Td 14.00–16.00',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih titik embun pukul 16.00 dikurangi pengamatan pukul 14.00 WIB.',
      },
      mean_margin_7: {
        label: 'Rata-rata margin THI 7 hari',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Rata-rata bergulir 7 hari dari selisih THI malam terhadap ambang bulannya (minimal 3 malam).',
      },
      mean_margin_21: {
        label: 'Rata-rata margin THI 21 hari',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Rata-rata bergulir 21 hari dari selisih THI malam terhadap ambang bulannya (minimal 10 malam).',
      },
      mean_heat: {
        label: 'Rata-rata THI siang–sore',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Rata-rata indeks THI dari seluruh pengamatan pukul 10.00–16.00 WIB.',
      },
      max_t: {
        label: 'Suhu maksimum siang',
        unit: '°C',
        group: 'thermal',
        description: 'Suhu udara tertinggi tercatat sepanjang jendela 06.00–16.00 WIB.',
      },
      storm_report: {
        label: 'Laporan badai guntur',
        unit: 'indikator biner',
        group: 'weather',
        description: 'Penanda apakah kode cuaca TS: tercatat antara pukul 06.00–16.00 WIB.',
      },
      morning_t: {
        label: 'Rata-rata suhu pagi',
        unit: '°C',
        group: 'thermal',
        description: 'Rata-rata suhu udara pada pengamatan pukul 06.00–09.00 WIB.',
      },
      wind: {
        label: 'Kecepatan angin sore',
        unit: 'm/s',
        group: 'weather',
        description: 'Rata-rata kecepatan angin pukul 14.00–16.00 WIB.',
      },
      previous: {
        label: 'THI malam D−1',
        unit: 'poin THI',
        group: 'base',
        description: 'Rata-rata indeks THI 8 jam pada malam sebelumnya (D−1).',
      },
      pressure: {
        label: 'Tekanan permukaan laut 16.00',
        unit: 'hPa',
        group: 'weather',
        description: 'Tekanan permukaan laut terakhir pada jendela 15.30–16.00 WIB.',
      },
      previous_temp: {
        label: 'Suhu udara malam D−1',
        unit: '°C',
        group: 'thermal',
        description: 'Rata-rata suhu udara selama 8 slot malam sebelumnya (22.00–05.00 WIB).',
      },
      t_16_12: {
        label: 'Perubahan suhu 12.00–16.00',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih suhu udara pukul 16.00 dikurangi pengamatan pukul 12.00 WIB.',
      },
      td_16_12: {
        label: 'Perubahan Td 12.00–16.00',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih titik embun pukul 16.00 dikurangi pengamatan pukul 12.00 WIB.',
      },
      pressure_24h: {
        label: 'Perubahan tekanan 24 jam',
        unit: 'hPa',
        group: 'weather',
        description: 'Selisih tekanan permukaan laut pukul 16.00 dibanding sehari sebelumnya.',
      },
      threshold: {
        label: 'Ambang P90 bulan berjalan',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Persentil ke-90 THI malam bulan tersebut dari periode referensi 2019–2022.',
      },
      cloud: {
        label: 'Tutupan awan 16.00 WIB',
        unit: 'okta (0–8)',
        group: 'weather',
        description: 'Tutupan lapisan awan pertama pukul 16.00 WIB.',
      },
      pressure_6h: {
        label: 'Perubahan tekanan 10.00–16.00',
        unit: 'hPa',
        group: 'weather',
        description: 'Selisih tekanan permukaan laut pukul 16.00 dikurangi pukul 10.00 WIB.',
      },
      td_16_24: {
        label: 'Perubahan Td 24 jam',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih titik embun pukul 16.00 dibanding pukul 16.00 hari sebelumnya.',
      },
      t_16_14: {
        label: 'Perubahan suhu 14.00–16.00',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih suhu udara pukul 16.00 dikurangi pengamatan pukul 14.00 WIB.',
      },
      cloud_mean: {
        label: 'Rata-rata awan sore',
        unit: 'okta (0–8)',
        group: 'weather',
        description: 'Rata-rata tutupan lapisan awan pertama pukul 14.00–16.00 WIB.',
      },
      cos_month: {
        label: 'Kosinus musiman bulan',
        unit: 'rad',
        group: 'base',
        description: 'Penyandian siklik bulan kalender cos(2π × bulan / 12).',
      },
      spread: {
        label: 'Depresi titik embun 16.00',
        unit: '°C',
        group: 'weather',
        description: 'Selisih suhu udara dan titik embun (T − Td) pada pukul 16.00 WIB.',
      },
      t_16_24: {
        label: 'Perubahan suhu 24 jam',
        unit: '°C',
        group: 'thermal',
        description: 'Selisih suhu udara pukul 16.00 dibanding pukul 16.00 hari sebelumnya.',
      },
      prev_cooling: {
        label: 'Pendinginan malam D−1',
        unit: '°C',
        group: 'thermal',
        description: 'Penurunan suhu malam sebelumnya dari slot 22.00 ke 05.00 WIB.',
      },
      rain_report: {
        label: 'Laporan hujan siang–sore',
        unit: 'indikator biner',
        group: 'weather',
        description: 'Penanda laporan presipitasi atau kode RA:/DZ: hingga pukul 16.00 WIB.',
      },
      wind_16: {
        label: 'Kecepatan angin 16.00 WIB',
        unit: 'm/s',
        group: 'weather',
        description: 'Kecepatan angin pada pengamatan terakhir jendela 15.30–16.00 WIB.',
      },
      wind_shift_e: {
        label: 'Pergeseran angin timur–barat',
        unit: 'm/s',
        group: 'weather',
        description: 'Perubahan komponen angin timur–barat dari jendela 08.00–11.00 ke 14.00–16.00 WIB.',
      },
      visibility: {
        label: 'Jarak pandang sore',
        unit: 'km',
        group: 'weather',
        description: 'Rata-rata jarak pandang horizontal pukul 14.00–16.00 WIB.',
      },
      wind_shift_n: {
        label: 'Pergeseran angin utara–selatan',
        unit: 'm/s',
        group: 'weather',
        description: 'Perubahan komponen angin utara–selatan dari jendela 08.00–11.00 ke 14.00–16.00 WIB.',
      },
      margin: {
        label: 'Margin THI malam D−1',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Selisih THI malam sebelumnya terhadap ambang P90 bulannya (≤ 0 untuk syarat berisiko).',
      },
      north: {
        label: 'Angin utara–selatan sore',
        unit: 'm/s',
        group: 'weather',
        description: 'Rata-rata komponen meridional angin (arah dari utara bernilai negatif) pukul 14.00–16.00 WIB.',
      },
    },
    literature: [
      {
        id: 'li-2020',
        title: 'Heat wave trends in Southeast Asia during 1979–2018: The impact of humidity',
        authorsYear: 'Xian-Xiang Li, 2020',
        scope: 'Asia Tenggara · Reanalisis ERA5 1979–2018',
        relevance: 'Membandingkan tren gelombang panas berbasis suhu vs kelembapan dan memotivasi pemeriksaan beban panas malam.',
        limitation: 'Tidak menguji prediktor titik embun pukul 16.00 pada jatah pilihan tetap di tingkat satu stasiun.',
        url: 'https://www.sciencedirect.com/science/article/pii/S004896972031175X',
      },
      {
        id: 'saobs-2022',
        title: 'Heat Wave Trends in Southeast Asia: Comparison of Results From Observation and Reanalysis Data',
        authorsYear: 'Tim Peneliti Asia Tenggara, 2022',
        scope: 'Asia Tenggara · SA-OBS, ERA5, CHIRTS',
        relevance: 'Menunjukkan perbedaan indikator antarproduk observasi dan reanalisis, menopang penggunaan observasi stasiun lokal langsung.',
        limitation: 'Berfokus pada tren klimatologis regional, bukan klasifikasi awal episode pukul 16.00.',
        url: 'https://doi.org/10.1029/2021GL097151',
      },
      {
        id: 'loveday-2025',
        title: 'Evaluation and Statistical Correction of Area-Based Heat Index Forecasts That Drive a Heatwave Warning Service',
        authorsYear: 'Nicholas Loveday & Maree Carroll, 2025',
        scope: 'Australia · Prakiraan indeks panas wilayah',
        relevance: 'Mendukung evaluasi kalibrasi statistik, frekuensi alarm berlebih, dan verifikasi sinyal harian.',
        limitation: 'Berbasis sistem peringatan operasional wilayah, berbeda dari eksperimen retrospektif satu stasiun.',
        url: 'https://doi.org/10.1175/WAF-D-24-0129.1',
      },
      {
        id: 'liu-2026',
        title: 'Climatic, population, and spatial co-location contributions to nighttime and compound heatwave exposure in Southeast Asia',
        authorsYear: 'Puyang Liu dkk., 2026',
        scope: 'Asia Tenggara · Suhu harian & paparan populasi',
        relevance: 'Mendekonstruksi paparan panas malam hari dan gabungan di Asia Tenggara.',
        limitation: 'Menganalisis tren dan paparan populasi, belum menjawab perbandingan model prediktif sore.',
        url: 'https://www.sciencedirect.com/science/article/pii/S2210670726008103',
      },
      {
        id: 'bmkg-2024',
        title: 'Status Iklim dan Kualitas Udara Indonesia 2024 (Lampiran THI) & Info Iklim Urban Jakarta',
        authorsYear: 'BMKG, 2024 / 2026',
        scope: 'Indonesia & Jabodetabek',
        relevance: 'Menetapkan definisi empiris THI = 0,8T + RH×T/500 yang digunakan dalam studi ini.',
        limitation: 'Arsip prakiraan operasional historis BMKG tidak tersedia untuk perbandingan langsung; THI luar ruang tidak mengukur tidur.',
        url: 'https://iklim.bmkg.go.id/id/urban-jakarta/',
      },
      {
        id: 'noaa-ghcnh',
        title: 'NOAA Global Historical Climatology Network hourly (GHCNh) · Station IDU096749-1',
        authorsYear: 'NOAA/NCEI (DOI: 10.25921/jp3d-3v19)',
        scope: 'Arsip Pengamatan Per Jam & Dokumentasi Kode Sumber',
        relevance: 'Sumber utama seluruh deret waktu observasi stasiun Soekarno–Hatta dan dokumentasi transisi kode 413.',
        limitation: 'Kolom mutu kosong pada kode 413 tidak membuktikan seluruh pemeriksaan mutu telah dilakukan.',
        url: 'https://doi.org/10.25921/jp3d-3v19',
      },
    ],
  },
  en: {
    brand: {
      studio: 'THE ARICH RESEARCH',
      title: 'Malam Gerah',
      subtitle: 'Comparative Study of Two Approaches to Estimating Humid-Heat Onset · Soekarno–Hatta',
      stationLabel: 'Station IDU096749-1 · Soekarno–Hatta, Tangerang',
      historicalBadge: 'Historical Research · Not Live Forecast',
      historicalTooltip:
        'Retrospective evaluation of archived NOAA GHCNh records (Jan–Nov 2026) at 16:00 WIB observation timestamps; transmission latency for live forecasting is unverified.',
    },
    nav: {
      modeLabel: 'View mode',
      monograph: 'Monograph',
      workbench: 'Workbench',
      langLabel: 'Language',
      themeLabel: 'Appearance theme',
      light: 'Light',
      dark: 'Dark',
      skipToContent: 'Skip to main content',
      infoLabel: 'Methodology and scope notes',
      dockLabel: 'Mobile quick navigation',
      dock: {
        monograph: 'Monograph',
        explorer: '334 Nights',
        evaluation: 'Evaluation',
        predictors: 'Predictors',
        audit: 'Audit',
      },
    },
    scopeRibbon: {
      label: 'Evaluation Scope',
      nonAdditivity: 'Both scopes overlap (Jan–Nov 2026) · must never be summed.',
      strictAlert: 'Strict Primary Test · 60 nights, 1 onset — limited evidence',
      switchToSensitivity: 'Switch to Sensitivity 413',
      scopes: {
        sensitivity: {
          name: 'Sensitivity 413',
          shortCount: '180 nights · 40 onsets',
          compactLabel: 'Sensitivity · 180',
          cleanShortCount: 'Sensitivity · 180 nights',
          evidenceBadge: 'Post-Hoc Source Sensitivity',
          detailNote:
            'Admits NOAA source code 413 METAR FM15/FM16 reports with blank quality flags starting March 27, 2026 under separate plausibility screening.',
        },
        strict: {
          name: 'Strict Primary Test',
          shortCount: '60 nights · 1 onset',
          compactLabel: 'Strict · 60',
          cleanShortCount: 'Strict · 60 nights',
          evidenceBadge: 'Limited Evidence (< 50 events)',
          detailNote:
            'Requires explicit good quality-control flags under the locked protocol; truncates at late March following the station source-code transition.',
        },
      },
    },
    chartChrome: {
      sourcePrefix: 'Source',
      showTable: 'View data table',
      hideTable: 'Hide data table',
      tableAriaPrefix: 'Accessible data table for',
      noData: 'No data available under this scope.',
    },
    caveats: {
      heading: 'Scientific Boundaries & Guardrails',
      historicalOnly:
        'Historical evaluation keyed to 16:00 WIB observation timestamps (Jan 1–Nov 30, 2026); operational report arrival times are unavailable.',
      outdoorOnly:
        'Measures outdoor station Temperature–Humidity Index (THI = 0.8T + RH×T/500); does not measure indoor conditions, sleep quality, or health outcomes.',
      nonAdditiveScopes:
        'The Strict Primary Test (60 nights) is a subset of Sensitivity 413 (180 nights); never sum counts across scopes.',
      monthFilterRule:
        'Month filtering narrows displayed rows only; retrospective fixed-budget rankings (5/10/20%) are always computed across the full period.',
      nonCausalRidge:
        'Local meteorological predictors are correlated; standardized Ridge coefficients represent conditional associations rather than causal effects.',
    },
    monograph: {
      heroEyebrow: 'Local Climate Research Monograph · Soekarno–Hatta Station',
      heroQuestion:
        'At four in the afternoon, following an ordinary night, how accurately can we tell whether tonight will initiate a humid-heat episode?',
      heroLead:
        'This study compares two approaches to estimating humid-heat onset risk on the exact same calendar dates: L2-Regularized Logistic Regression modeling onset probability directly, versus Ridge Regression predicting continuous 8-hour nighttime THI from 37 local predictors before converting distance above the monthly threshold into calibrated probabilities.',
      openWorkbenchCta: 'Open Research Workbench',
      inspectCaseOct1: 'Inspect Oct 1, 2026',
      inspectCaseMay15: 'Inspect May 15, 2026',
      chapters: [
        {
          number: '01',
          kicker: 'Research Question & 2026 Source Change',
          title: 'When Station Quality Encoding Shifted on March 27',
          summary:
            'Under the locked quality rule requiring explicit good-quality flags, January–November 2026 yields only 60 verified post-ordinary nights and 1 onset because temperature reports switched to NOAA source code 413 with blank quality flags on March 27 at 08:00 WIB. A separate post-hoc sensitivity scope admits source 413 FM15/FM16 reports under plausibility bounds, yielding 180 verified nights and 40 onsets.',
          callout:
            'On the sole onset in the strict scope (Feb 21, 2026), calibrated Ridge THI placed it inside the top 6 selections (10% budget), yet both methods remained below their daily afternoon signal cutoffs.',
          bullets: [
            'Episode onset definition: 8-hour mean THI (22:00–05:00 WIB) exceeding that month’s 2019–2022 P90 immediately following one complete night at or below its own monthly P90.',
            'Missing pressure and visibility values from April onward use frozen training medians in the sensitivity pathway.',
            'Both scopes overlap across Jan–Mar 2026 and are always reported separately.',
          ],
        },
        {
          number: '02',
          kicker: 'Probability Quality & Fixed Budgets',
          title: 'Probability Calibration Improves While 10% Fixed-Budget Hits Tie',
          summary:
            'Across the 180 nights in Sensitivity 413, calibrated Ridge THI reduced Brier error by 18.8% (0.1115 vs 0.1373; difference −0.0258, 95% block bootstrap CI −0.0419 to −0.0094) and increased ROC-AUC (0.905 vs 0.864) and Average Precision (0.691 vs 0.644). Yet at an equal 10% selection budget (18 picks), both methods captured 12 of 40 onsets.',
          callout:
            'Both agreed on 9 onsets, with 3 uniquely captured by Ridge THI and 3 uniquely captured by L2 Logistic Regression — a net difference of 0 per 100 picks (14-day block 95% CI: −20.0 to +27.8).',
          bullets: [
            'Mean predicted probabilities for Ridge THI (17.8%) and L2 Logistic (13.1%) still sit below the observed onset rate (22.2%).',
            'At 5% budget (9 picks): Ridge THI finds 7 vs 6 for L2 Logistic; at 20% budget (36 picks): both find 23.',
            'Across the post-transition April–November subset (117 nights, 39 onsets), Ridge THI captures 9/11 picks vs 8/11 for L2 Logistic.',
          ],
        },
        {
          number: '03',
          kicker: 'Daily 16:00 WIB Decision Simulation',
          title: 'Trading Additional Detections Against False Alarms',
          summary:
            'When issuing daily signals whenever scores exceed each model’s forward-validation 90th percentile (0.40056 for Ridge THI vs 0.28085 for L2 Logistic), Ridge THI triggered 32 verified signals (20 true onsets, 12 false alarms, 20 missed) compared with 22 signals from L2 Logistic (14 true onsets, 8 false alarms, 26 missed).',
          callout:
            'The 10 extra daily signals yield 6 net additional true onsets at the cost of 4 additional false alarms. Case studies on Oct 1 and May 15 illustrate both directions of divergence.',
          bullets: [
            'Oct 1, 2026 (actual onset: THI 26.14 vs threshold 25.57): Ridge THI triggered (0.590) while L2 Logistic stayed silent (0.268).',
            'May 15, 2026 (actual onset: THI 26.52 vs threshold 26.42): L2 Logistic triggered (0.298) while Ridge THI missed (0.246).',
            '95% bootstrap intervals per 100 nights span −1.61 to +6.63 for false-alarm differences and −7.87 to 0 for missed onsets.',
          ],
        },
        {
          number: '04',
          kicker: 'Candidate Selection & 37 Local Predictors',
          title: 'Why Calibrated Ridge THI Led Forward Validation',
          summary:
            'Twenty-seven candidates were screened on 2023–2025 forward validation (747 nights, 112 events) with strict temporal locking prior to 2026. Ridge regression (regularization penalty 75) over 37 local Soekarno–Hatta predictors achieved the highest composite objective (0.448, 32 hits in 73 picks), before final refitting on 1,933 nights (218 onsets) across 2019–2025.',
          callout:
            'The three largest standardized coefficients correspond to 16:00 WIB dew point (+0.137 THI/SD), afternoon east–west wind (−0.128 THI/SD), and 16:00 WIB THI (+0.095 THI/SD).',
          bullets: [
            'Adding Halim observations was tested in regional candidates but did not beat the single-station local setup.',
            '7-day and 21-day rolling THI margins, 2-hour dew-point shifts (14:00–16:00), and thunderstorm flags add synoptic context.',
            'Monotonic logistic calibration maps raw Ridge distance-to-threshold probabilities using strictly prior forward predictions.',
          ],
        },
        {
          number: '05',
          kicker: 'Allocation Diagnostic & Research Decision',
          title: 'Separating Target Focusing from Model Improvements',
          summary:
            'Across all 281 verified nights in Sensitivity 413 (28 selections, 105 total hot nights), ranking all nights with L2 Logistic catches 25 hot nights (6 onsets + 19 continuations). Redirecting all 28 picks solely toward post-ordinary onset candidates raises captured onsets to 20 (L2 Logistic) and 17 (Ridge THI), while dropping all continuations.',
          callout:
            'A hybrid policy preserving L2 Logistic continuation slots while re-ranking remaining slots with Ridge THI captures 24 hot nights (19 continuations + 5 onsets). Research decision: keep both approaches side by side.',
          bullets: [
            'In 2024–2025 development (64 picks), focusing L2 Logistic onto post-ordinary nights raised onset detections from 7 to 23.',
            'Evidence in 2026 remains insufficient to declare an operational winner without a new consistent-quality evaluation period.',
            'Results must always display scope, selection budget, and the true-positive vs false-alarm tradeoff together.',
          ],
        },
      ],
    },
    workbench: {
      tabs: {
        explorer: {
          label: 'Night Explorer',
          description:
            'Complete 334-day afternoon decision calendar (Jan–Nov 2026), model disagreement filters, and direct Night Inspector drill-down.',
        },
        evaluation: {
          label: 'Evaluation & Bootstrap',
          description:
            'Side-by-side fixed budgets (5/10/20%), daily 16:00 WIB signal simulations, all-nights allocation strategies, and block bootstrap intervals (7/14/28d).',
        },
        predictors: {
          label: 'Predictors & Calibration',
          description:
            'Standardized coefficients for all 37 Ridge THI predictors, quantile-bin reliability curves, and 2023–2025 forward validation metrics.',
        },
        audit: {
          label: 'Source Audit & Verification',
          description:
            'NOAA GHCNh source transition (223 to 413), monthly completeness, April–November post-change diagnostic, and 28 cryptographic integrity checks.',
        },
      },
      filters: {
        monthAll: 'All months (Jan–Nov)',
        monthLabel: 'Month',
        outcomeLabel: 'Night Status',
        outcomeAll: 'All calendar dates (334)',
        outcomeOnset: 'Actual onset',
        outcomeVerifiedNonOnset: 'Verified ordinary night',
        outcomeAfterHot: 'After hot night',
        outcomeUnverified: 'Unverified target',
        outcomeMissingInputs: 'Missing 16:00 / D−1 inputs',
        disagreementOnly: 'Model disagreement only',
        budgetLabel: 'Fixed Selection Budget',
        blockDaysLabel: 'Bootstrap Block',
        monthFilterWarning:
          'Month filters narrow visible nights without recomputing full-period 5/10/20% rankings.',
      },
      columns: {
        date: 'Afternoon Date',
        status: 'Status',
        previousThi: 'D−1 THI',
        afternoonT: '16:00 T',
        afternoonTd: '16:00 Td',
        targetThi: 'Night THI',
        thresholdThi: 'P90 Cutoff',
        nHours: 'Slots',
        logisticScore: 'Logistic L2',
        ridgeScore: 'Ridge THI',
        signals: '16:00 Signal',
        picks: '10% Budget',
      },
    },
    inspector: {
      titlePrefix: 'Night Inspector',
      closeAria: 'Close night inspector panel',
      copyLink: 'Copy night link',
      copiedLink: 'Copied!',
      decisionContextHeading: '16:00 WIB Decision Context',
      priorNightLabel: 'Prior Night (D−1) THI',
      priorThresholdLabel: 'D−1 Monthly P90',
      priorMarginLabel: 'D−1 Margin',
      afternoonObsLabel: 'Afternoon Observation',
      nightTargetLabel: 'Actual Night D THI',
      nightThresholdLabel: 'Month D P90',
      completenessLabel: 'Night Completeness',
      slotsUnit: 'of 8 slots',
      curveHeading: 'Hourly Nighttime THI Curve (22:00–05:00 WIB)',
      curveSubtitle: 'Missing hourly slots are shown as explicit gaps and are never interpolated.',
      missingSlotsWarning:
        'Fewer than 8 valid hourly slots were recorded; actual nighttime THI remains missing (null) and is never treated as a negative label.',
      noHourlyRows: 'No hourly nighttime observations passed screening on this calendar date.',
      hourSlotCol: 'WIB Slot',
      tempCol: 'Temp (°C)',
      dewPointCol: 'Dew Point (°C)',
      thiCol: 'THI',
      reportTypeCol: 'Type',
      modelsHeading: 'Historical Risk Scores, Daily Signals & Budget Picks',
      probabilityScaleNote:
        'Historical scores on 0–1 scale (vertical ticks mark each model’s forward-validation P90 daily signal cutoff).',
      persistenceNote:
        'THI persistence represents D−1 margin in index points (previous THI minus D−1 threshold), not a probability.',
      dailySignalLabel: '16:00 Signal',
      dailyCutoffLabel: 'Daily cutoff',
      budgetPicksLabel: 'Retrospective budget',
      signalTriggered: 'Signal Triggered',
      signalSilent: 'Silent',
      pickedLabel: 'Picked',
      notPickedLabel: 'No',
      statuses: {
        onset: 'Actual Episode Onset',
        verifiedOrdinary: 'Verified Ordinary Night',
        afterHotNight: 'After Hot Night (Outside Target)',
        unverifiedTarget: 'Eligible · Unverified Target',
        missingInputs: 'Missing Required Inputs',
      },
    },
    predictors: {
      afternoon_td: {
        label: '16:00 WIB dew point',
        unit: '°C',
        group: 'base',
        description: 'Latest valid dew point observation inside the 15:30–16:00 WIB window.',
      },
      east: {
        label: 'Afternoon east–west wind',
        unit: 'm/s',
        group: 'weather',
        description: 'Mean zonal wind component (easterly negative) across 14:00–16:00 WIB.',
      },
      heat_16: {
        label: '16:00 WIB THI',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Temperature–Humidity Index (0.8T + RH×T/500) at the 16:00 WIB observation.',
      },
      afternoon_t: {
        label: '16:00 WIB air temperature',
        unit: '°C',
        group: 'base',
        description: 'Latest valid air temperature inside the 15:30–16:00 WIB window.',
      },
      sin_month: {
        label: 'Seasonal month sine',
        unit: 'rad',
        group: 'base',
        description: 'Cyclic calendar encoding sin(2π × month / 12).',
      },
      previous_td: {
        label: 'Prior-night (D−1) dew point',
        unit: '°C',
        group: 'thermal',
        description: 'Mean dew point across all 8 valid slots of the preceding night (22:00–05:00 WIB).',
      },
      td_16_14: {
        label: '2h dew-point change (14–16h)',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB dew point minus the 14:00 WIB observation.',
      },
      mean_margin_7: {
        label: '7-day mean THI margin',
        unit: 'poin THI',
        group: 'thermal',
        description: '7-day rolling mean of nighttime THI minus monthly P90 (minimum 3 valid nights).',
      },
      mean_margin_21: {
        label: '21-day mean THI margin',
        unit: 'poin THI',
        group: 'thermal',
        description: '21-day rolling mean of nighttime THI minus monthly P90 (minimum 10 valid nights).',
      },
      mean_heat: {
        label: 'Daytime mean THI (10–16h)',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Mean THI over all observations from 10:00 through 16:00 WIB.',
      },
      max_t: {
        label: 'Daytime peak temperature',
        unit: '°C',
        group: 'thermal',
        description: 'Maximum air temperature observed between 06:00 and 16:00 WIB.',
      },
      storm_report: {
        label: 'Thunderstorm report',
        unit: 'indikator biner',
        group: 'weather',
        description: 'Indicator for any recorded TS: weather report between 06:00 and 16:00 WIB.',
      },
      morning_t: {
        label: 'Morning mean temperature',
        unit: '°C',
        group: 'thermal',
        description: 'Mean air temperature across observations from 06:00 to 09:00 WIB.',
      },
      wind: {
        label: 'Afternoon wind speed',
        unit: 'm/s',
        group: 'weather',
        description: 'Mean wind speed across 14:00–16:00 WIB.',
      },
      previous: {
        label: 'Prior-night (D−1) THI',
        unit: 'poin THI',
        group: 'base',
        description: '8-hour mean THI on the preceding night (D−1).',
      },
      pressure: {
        label: '16:00 WIB sea-level pressure',
        unit: 'hPa',
        group: 'weather',
        description: 'Latest sea-level pressure inside the 15:30–16:00 WIB window.',
      },
      previous_temp: {
        label: 'Prior-night (D−1) temperature',
        unit: '°C',
        group: 'thermal',
        description: 'Mean air temperature across all 8 slots of the preceding night.',
      },
      t_16_12: {
        label: '4h temperature change (12–16h)',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB air temperature minus the 12:00 WIB observation.',
      },
      td_16_12: {
        label: '4h dew-point change (12–16h)',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB dew point minus the 12:00 WIB observation.',
      },
      pressure_24h: {
        label: '24h pressure change',
        unit: 'hPa',
        group: 'weather',
        description: '16:00 WIB sea-level pressure minus the prior day’s 16:00 WIB reading.',
      },
      threshold: {
        label: 'Current month P90 threshold',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Reference 90th-percentile nighttime THI for the current calendar month (2019–2022).',
      },
      cloud: {
        label: '16:00 WIB cloud cover',
        unit: 'okta (0–8)',
        group: 'weather',
        description: 'First sky-cover layer amount at 16:00 WIB.',
      },
      pressure_6h: {
        label: '6h pressure change (10–16h)',
        unit: 'hPa',
        group: 'weather',
        description: '16:00 WIB sea-level pressure minus the 10:00 WIB observation.',
      },
      td_16_24: {
        label: '24h dew-point change',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB dew point minus the previous day’s 16:00 WIB dew point.',
      },
      t_16_14: {
        label: '2h temperature change (14–16h)',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB air temperature minus the 14:00 WIB observation.',
      },
      cloud_mean: {
        label: 'Afternoon mean cloud cover',
        unit: 'okta (0–8)',
        group: 'weather',
        description: 'Mean first sky-cover layer across 14:00–16:00 WIB.',
      },
      cos_month: {
        label: 'Seasonal month cosine',
        unit: 'rad',
        group: 'base',
        description: 'Cyclic calendar encoding cos(2π × month / 12).',
      },
      spread: {
        label: '16:00 WIB dew-point depression',
        unit: '°C',
        group: 'weather',
        description: 'Air temperature minus dew point (T − Td) at 16:00 WIB.',
      },
      t_16_24: {
        label: '24h temperature change',
        unit: '°C',
        group: 'thermal',
        description: '16:00 WIB air temperature minus the previous day’s 16:00 WIB temperature.',
      },
      prev_cooling: {
        label: 'Prior-night overnight cooling',
        unit: '°C',
        group: 'thermal',
        description: 'Prior-night 22:00 WIB temperature minus 05:00 WIB temperature.',
      },
      rain_report: {
        label: 'Daytime rain report',
        unit: 'indikator biner',
        group: 'weather',
        description: 'Indicator for positive precipitation or RA:/DZ: codes up to 16:00 WIB.',
      },
      wind_16: {
        label: '16:00 WIB wind speed',
        unit: 'm/s',
        group: 'weather',
        description: 'Latest wind speed inside the 15:30–16:00 WIB window.',
      },
      wind_shift_e: {
        label: 'Diurnal east–west wind shift',
        unit: 'm/s',
        group: 'weather',
        description: 'Afternoon (14:00–16:00) minus morning (08:00–11:00) zonal wind.',
      },
      visibility: {
        label: 'Afternoon visibility',
        unit: 'km',
        group: 'weather',
        description: 'Mean horizontal visibility across 14:00–16:00 WIB.',
      },
      wind_shift_n: {
        label: 'Diurnal north–south wind shift',
        unit: 'm/s',
        group: 'weather',
        description: 'Afternoon (14:00–16:00) minus morning (08:00–11:00) meridional wind.',
      },
      margin: {
        label: 'Prior-night (D−1) THI margin',
        unit: 'poin THI',
        group: 'thermal',
        description: 'Prior-night THI minus its own monthly P90 cutoff (≤ 0 defines at-risk eligibility).',
      },
      north: {
        label: 'Afternoon north–south wind',
        unit: 'm/s',
        group: 'weather',
        description: 'Mean meridional wind component (northerly negative) across 14:00–16:00 WIB.',
      },
    },
    literature: [
      {
        id: 'li-2020',
        title: 'Heat wave trends in Southeast Asia during 1979–2018: The impact of humidity',
        authorsYear: 'Xian-Xiang Li, 2020',
        scope: 'Southeast Asia · ERA5 Reanalysis 1979–2018',
        relevance: 'Contrasts dry vs humid heatwave trends and motivates explicit nocturnal humid-heat evaluation.',
        limitation: 'Does not test 16:00 WIB dew-point predictors under fixed-budget station ranking.',
        url: 'https://www.sciencedirect.com/science/article/pii/S004896972031175X',
      },
      {
        id: 'saobs-2022',
        title: 'Heat Wave Trends in Southeast Asia: Comparison of Results From Observation and Reanalysis Data',
        authorsYear: 'Southeast Asia Comparison Study, 2022',
        scope: 'Southeast Asia · SA-OBS, ERA5, CHIRTS',
        relevance: 'Demonstrates divergence across observational vs reanalysis heat metrics, supporting direct station observations.',
        limitation: 'Targets regional climatological trends rather than 16:00 WIB onset prediction.',
        url: 'https://doi.org/10.1029/2021GL097151',
      },
      {
        id: 'loveday-2025',
        title: 'Evaluation and Statistical Correction of Area-Based Heat Index Forecasts That Drive a Heatwave Warning Service',
        authorsYear: 'Nicholas Loveday & Maree Carroll, 2025',
        scope: 'Australia · Area-based operational heat forecasts',
        relevance: 'Supports statistical calibration checks, over-warning diagnostics, and daily signal frequency evaluation.',
        limitation: 'Operational gridded warning context differs from single-station retrospective research.',
        url: 'https://doi.org/10.1175/WAF-D-24-0129.1',
      },
      {
        id: 'liu-2026',
        title: 'Climatic, population, and spatial co-location contributions to nighttime and compound heatwave exposure in Southeast Asia',
        authorsYear: 'Puyang Liu et al., 2026',
        scope: 'Southeast Asia · Daily temperature & population exposure',
        relevance: 'Decomposes nighttime and compound heatwave exposure across Southeast Asia.',
        limitation: 'Focuses on exposure trends rather than afternoon predictive skill.',
        url: 'https://www.sciencedirect.com/science/article/pii/S2210670726008103',
      },
      {
        id: 'bmkg-2024',
        title: 'Indonesia Climate State 2024 (THI Appendix) & Jakarta Urban Climate Info',
        authorsYear: 'BMKG, 2024 / 2026',
        scope: 'Indonesia & Greater Jakarta',
        relevance: 'Documents the empirical THI formula (0.8T + RH×T/500) adopted across this study.',
        limitation: 'Archived operational BMKG forecasts are unavailable for benchmarking; outdoor THI does not measure indoor sleep.',
        url: 'https://iklim.bmkg.go.id/id/urban-jakarta/',
      },
      {
        id: 'noaa-ghcnh',
        title: 'NOAA Global Historical Climatology Network hourly (GHCNh) · Station IDU096749-1',
        authorsYear: 'NOAA/NCEI (DOI: 10.25921/jp3d-3v19)',
        scope: 'Hourly Station Archive & Source-Code Documentation',
        relevance: 'Primary observational archive for Soekarno–Hatta and source-413 transition audit.',
        limitation: 'Blank quality flags on source 413 do not prove full upstream QC execution.',
        url: 'https://doi.org/10.25921/jp3d-3v19',
      },
    ],
  },
};
