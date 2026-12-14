import { useEffect, useMemo, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FlaskConical,
  Radio,
  Scale,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatInterval,
  formatNumber,
  formatPercent,
  formatSignedDelta,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  AppMode,
  BlockDays,
  Lang,
  MetaPayload,
  ScopeId,
  ScopePayload,
  Theme,
  WorkbenchTab,
} from '../../types/research';
import { AllocationSummaryCard } from './AllocationSummaryCard';
import { DecisionLensBoard } from './DecisionLensBoard';
import { DuskHeroBrief } from './DuskHeroBrief';
import { Replay1600Card } from './Replay1600Card';
import { ThermalStrip334 } from './ThermalStrip334';

export interface MonographViewProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  strictData: ScopePayload;
  sensitivityData: ScopePayload;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
  onSelectDate: (date: string) => void;
  onSwitchMode: (mode: AppMode, tab?: WorkbenchTab) => void;
}

interface ChapterNavItem {
  id: string;
  num: string;
  titleId: string;
  titleEn: string;
}

const CHAPTER_NAV: readonly ChapterNavItem[] = [
  {
    id: 'chapter-1',
    num: '01',
    titleId: 'Pertanyaan & Definisi THI',
    titleEn: 'The 16:00 Question & THI',
  },
  {
    id: 'chapter-2',
    num: '02',
    titleId: 'Kalender 2026 & Kode 413',
    titleEn: '2026 Calendar & Source 413',
  },
  {
    id: 'chapter-3',
    num: '03',
    titleId: 'Dua Pendekatan & Evaluasi',
    titleEn: 'Two Approaches & Evaluation',
  },
  {
    id: 'chapter-4',
    num: '04',
    titleId: 'Putar Ulang 16.00 & Alokasi',
    titleEn: '16:00 Replay & Allocation',
  },
  {
    id: 'chapter-5',
    num: '05',
    titleId: 'Kalibrasi, Ketidakpastian & Batas',
    titleEn: 'Calibration, Bootstrap & Limits',
  },
];

const BLOCK_ORDER: readonly BlockDays[] = [7, 14, 28];

export function MonographView({
  scope,
  scopeData,
  strictData,
  sensitivityData,
  meta,
  lang,
  theme,
  onSelectDate,
  onSwitchMode,
}: MonographViewProps) {
  const shouldReduceMotion = useReducedMotion();
  const [activeChapter, setActiveChapter] = useState<string>('chapter-1');

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 30 };

  const t = COPY[lang];
  const l2Full = getModelLabel('V1_B', lang, 'full');
  const l2Short = getModelLabel('V1_B', lang, 'short');
  const l2Approach = getModelLabel('V1_B', lang, 'approach');
  const ridgeFull = getModelLabel('V2', lang, 'full');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const ridgeApproach = getModelLabel('V2', lang, 'approach');

  const l2Color = getModelColor('V1_B', theme);
  const ridgeColor = getModelColor('V2', theme);

  useEffect(() => {
    const ids = CHAPTER_NAV.map((c) => c.id);
    const elements = ids
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0 || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);
        const first = visible[0];
        if (first?.target.id) {
          setActiveChapter(first.target.id);
        }
      },
      { rootMargin: '-18% 0px -65% 0px', threshold: 0 },
    );

    for (const el of elements) {
      observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  const jumpToChapter = (id: string) => {
    setActiveChapter(id);
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({
        behavior: shouldReduceMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    }
  };

  const brierRelChange = useMemo(() => {
    const b1 = scopeData.summary.metrics.V1_B.brier;
    const b2 = scopeData.summary.metrics.V2.brier;
    return b1 > 0 ? (b2 - b1) / b1 : 0;
  }, [scopeData.summary.metrics]);

  const top3Predictors = useMemo(() => meta.ridgeCoefficients.slice(0, 3), [meta.ridgeCoefficients]);

  const devPooled = useMemo(() => {
    const l2Rows = meta.development.filter((d) => d.model === 'V1_B');
    const ridgeRows = meta.development.filter((d) => d.model === 'V2_raw');
    return {
      k: l2Rows.reduce((s, r) => s + r.k, 0),
      l2Tp: l2Rows.reduce((s, r) => s + r.tp, 0),
      ridgeTp: ridgeRows.reduce((s, r) => s + r.tp, 0),
    };
  }, [meta.development]);

  const sortedUncertainty = useMemo(() => {
    return BLOCK_ORDER.map((b) =>
      scopeData.summary.uncertainty.find((u) => u.block_days === b),
    ).filter((u): u is NonNullable<typeof u> => u !== undefined);
  }, [scopeData.summary.uncertainty]);

  return (
    <div data-monograph-theme={theme}>
      <DuskHeroBrief
        scope={scope}
        scopeData={scopeData}
        lang={lang}
        onSwitchMode={onSwitchMode}
        onSelectDate={onSelectDate}
      />

      {/* Compact Optical Glass Horizontal Chapter Bar (< xl viewports) */}
      <nav
        aria-label={lang === 'id' ? 'Navigasi bab monograf' : 'Monograph chapter navigation'}
        className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 xl:hidden"
      >
        <div className="optical-glass-pill flex gap-1 overflow-x-auto p-1">
          {CHAPTER_NAV.map((ch) => {
            const active = activeChapter === ch.id;
            return (
              <button
                key={ch.id}
                type="button"
                onClick={() => jumpToChapter(ch.id)}
                className="relative shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="chapter-mobile-pill"
                    transition={springTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--glass-pill-active-bg)',
                      boxShadow: 'var(--glass-pill-active-shadow)',
                      borderTop: '1px solid var(--border-specular)',
                    }}
                  />
                )}
                <span className="tabular-nums relative z-10 mr-1 opacity-75">{ch.num}</span>
                <span className="relative z-10">{lang === 'id' ? ch.titleId : ch.titleEn}</span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Main Monograph Container: Floating Optical Chapter Rail (xl) + Editorial Narrative */}
      <div className="mx-auto max-w-[1380px] px-4 pt-10 pb-24 sm:px-6 sm:pt-14 md:pb-12 lg:px-8 lg:pt-16">
        <div className="xl:grid xl:grid-cols-[236px_minmax(0,1fr)] xl:gap-12">
          {/* Compact Optical-Glass Floating Chapter Rail on xl desktop */}
          <aside className="hidden xl:block">
            <nav
              aria-label={lang === 'id' ? 'Daftar bab monograf' : 'Monograph chapters'}
              className="optical-glass-slab sticky top-24 rounded-[22px] p-3.5"
            >
              <div
                className="px-2.5 pb-2 text-[10px] font-semibold uppercase tracking-[0.18em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {lang === 'id' ? 'Alur Monograf' : 'Monograph Chapters'}
              </div>

              <div className="space-y-1">
                {CHAPTER_NAV.map((ch) => {
                  const active = activeChapter === ch.id;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() => jumpToChapter(ch.id)}
                      aria-current={active ? 'location' : undefined}
                      className="relative flex w-full items-start gap-2.5 rounded-xl px-2.5 py-2 text-left text-xs transition-colors"
                      style={{
                        color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                        fontWeight: active ? 600 : 400,
                      }}
                    >
                      {active && (
                        <motion.span
                          layoutId="chapter-rail-indicator"
                          transition={springTransition}
                          aria-hidden="true"
                          className="absolute inset-0 rounded-xl"
                          style={{
                            background: 'var(--glass-pill-active-bg)',
                            boxShadow: 'var(--glass-pill-active-shadow)',
                            borderTop: '1px solid var(--border-specular)',
                          }}
                        />
                      )}
                      <span className="tabular-nums relative z-10 text-[11px] font-semibold">
                        {ch.num}
                      </span>
                      <span className="relative z-10 leading-snug">
                        {lang === 'id' ? ch.titleId : ch.titleEn}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="specular-divider my-3" />
              <div className="px-2 text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                <div className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  {t.scopeRibbon.scopes[scope].name}
                </div>
                <div className="mt-0.5">
                  {t.scopeRibbon.scopes[scope].shortCount}
                </div>
              </div>
            </nav>
          </aside>

          {/* Main Chapters Column with Generous Breathing Room */}
          <div className="min-w-0 space-y-20 sm:space-y-24">
            {/* ===================================================================== */}
            {/* CHAPTER 01                                                            */}
            {/* ===================================================================== */}
            <section id="chapter-1" className="scroll-mt-24 space-y-8">
              <div className="max-w-[720px] space-y-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="tabular-nums">01</span>
                  <span>·</span>
                  <span>
                    {lang === 'id'
                      ? 'Pertanyaan Pukul 16.00 WIB & Definisi THI'
                      : 'The 16:00 WIB Question & THI Definition'}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-semibold leading-snug sm:text-4xl">
                  {lang === 'id'
                    ? 'Mengenali Malam Gerah Pertama Sebelum Malam Tiba'
                    : 'Recognizing the First Uncomfortably Hot Night Before Nightfall'}
                </h2>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {lang === 'id'
                    ? 'Di Bandara Internasional Soekarno–Hatta, panas lembap malam hari jarang hadir tanpa jejak siang hari. Pertanyaan praktis studi ini terkunci tepat pada observasi pukul 16.00 WIB: setelah satu malam biasa, seberapa jauh sinyal meteorologis sore hari mampu membedakan malam yang akan memicu awal episode gerah dari malam yang tetap biasa?'
                    : 'At Soekarno–Hatta International Airport, oppressive nighttime humidity rarely arrives without afternoon precursors. This study locks the decision point at 16:00 WIB: immediately after an ordinary night, how accurately can afternoon station observations separate an incoming humid-heat episode onset from another ordinary night?'}
                </p>
              </div>

              {/* Breakout Station Observatory Glass Card + THI Anatomy Slab */}
              <div className="max-w-[1120px] grid gap-5 lg:grid-cols-12">
                {/* Station Observatory Glass Card backed by ./assets/soetta-isobar-map.png */}
                <div
                  className="relative overflow-hidden rounded-[24px] p-6 lg:col-span-5"
                  style={{
                    backgroundColor: '#070C17',
                    color: '#F4F1EA',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    borderTopColor: 'rgba(255, 255, 255, 0.28)',
                    boxShadow:
                      '0 24px 60px -16px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  }}
                >
                  <img
                    src="./assets/soetta-isobar-map.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-55"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(160deg, rgba(7, 12, 23, 0.72) 0%, rgba(5, 8, 17, 0.90) 100%)',
                    }}
                  />

                  <div className="relative z-10 flex h-full flex-col justify-between space-y-6">
                    <div>
                      <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em]" style={{ color: '#94A3B8' }}>
                        <Radio className="h-3.5 w-3.5 text-[#FF8A4C]" aria-hidden="true" />
                        <span>{lang === 'id' ? 'Observatorium Stasiun' : 'Station Observatory'}</span>
                      </div>
                      <h3 className="font-editorial mt-2 text-2xl font-semibold text-[#F4F1EA]">
                        Soekarno–Hatta
                      </h3>
                      <p className="tabular-nums mt-1 text-xs" style={{ color: '#CBD5E1' }}>
                        IDU096749-1 · 6°07&apos;S 106°39&apos;E · Tangerang
                      </p>
                    </div>

                    <div className="space-y-2 text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>
                      <div
                        className="h-px w-full"
                        style={{
                          background:
                            'linear-gradient(90deg, rgba(255,255,255,0.22), transparent)',
                        }}
                      />
                      <p className="pt-2">
                        {lang === 'id'
                          ? '334 hari evaluasi retrospektif (1 Jan – 30 Nov 2026) dari arsip per jam NOAA GHCNh menggunakan observasi luar ruang.'
                          : '334 retrospective calendar days (Jan 1 – Nov 30, 2026) from the NOAA GHCNh hourly archive using outdoor station sensors.'}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Clean Borderless THI Formula & Precondition Slab */}
                <div className="optical-glass-slab rounded-[24px] p-6 lg:col-span-7 space-y-5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <span
                      className="text-[11px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: 'var(--ink-muted)' }}
                    >
                      {lang === 'id' ? 'Indeks Suhu–Kelembapan (THI BMKG)' : 'Temperature–Humidity Index (THI)'}
                    </span>
                    <code
                      className="tabular-nums optical-glass-pill px-3 py-1 text-sm font-semibold"
                      style={{ color: 'var(--ink-primary)' }}
                    >
                      THI = 0,8 × T + (RH × T) / 500
                    </code>
                  </div>

                  <p className="text-sm leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {lang === 'id'
                      ? 'T adalah suhu udara luar ruang (°C) dan RH kelembapan relatif (%) dari suhu serta titik embun per jam. Rata-rata THI malam dihitung tepat pada 8 slot jam lengkap (22.00 hingga 05.00 WIB).'
                      : 'T is outdoor air temperature (°C) and RH is relative humidity (%) computed from hourly temperature and dew point. Nighttime THI is the exact 8-slot mean from 22:00 through 05:00 WIB.'}
                  </p>

                  <div className="specular-divider" />

                  <div className="grid gap-5 sm:grid-cols-2 text-xs">
                    <div>
                      <div className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {lang === 'id' ? 'Ambang P90 Bulanan (2019–2022)' : 'Monthly P90 Threshold (2019–2022)'}
                      </div>
                      <p className="mt-1.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {lang === 'id'
                          ? 'Suatu malam digolongkan gerah apabila rata-rata THI 8 jam melampaui persentil ke-90 bulan kalender tersebut pada periode referensi 2019–2022.'
                          : 'A night counts as hot when its 8-hour mean THI exceeds that calendar month’s 90th percentile from the 2019–2022 baseline.'}
                      </p>
                    </div>

                    <div>
                      <div className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {lang === 'id'
                          ? 'Prasyarat Malam Biasa (D−1 ≤ P90)'
                          : 'Ordinary-Night Precondition (D−1 ≤ P90)'}
                      </div>
                      <p className="mt-1.5 leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                        {lang === 'id'
                          ? 'Hanya malam setelah malam D−1 yang lengkap (8/8 slot) dan tidak melampaui ambangnya yang masuk sasaran awal episode; malam lanjutan episode dikeluarkan.'
                          : 'Only nights following a complete (8/8 slots) prior night at or below its own monthly P90 qualify for onset risk; episode continuations are excluded.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ===================================================================== */}
            {/* CHAPTER 02                                                            */}
            {/* ===================================================================== */}
            <section id="chapter-2" className="scroll-mt-24 space-y-8">
              <div className="max-w-[720px] space-y-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="tabular-nums">02</span>
                  <span>·</span>
                  <span>
                    {lang === 'id'
                      ? 'Kalender 334 Hari & Transisi Sumber NOAA 413'
                      : '334-Day Calendar & NOAA Source 413 Transition'}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-semibold leading-snug sm:text-4xl">
                  {t.monograph.chapters[0]?.title}
                </h2>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {t.monograph.chapters[0]?.summary}
                </p>

                <blockquote
                  className="optical-glass-slab rounded-2xl border-l-4 px-5 py-4 text-sm leading-relaxed"
                  style={{
                    borderLeftColor: 'var(--color-warning)',
                    color: 'var(--ink-primary)',
                  }}
                >
                  {t.monograph.chapters[0]?.callout}
                </blockquote>
              </div>

              {/* Breakout Strict vs Sensitivity Integrity Table + ThermalStrip334 */}
              <div className="max-w-[1120px] space-y-6">
                <div className="optical-glass-slab overflow-hidden rounded-[24px] p-5 sm:p-6">
                  <div className="mb-4">
                    <h3 className="font-editorial text-lg font-semibold">
                      {lang === 'id'
                        ? 'Perbandingan Cakupan: Uji Utama Ketat vs Sensitivitas 413'
                        : 'Scope Integrity: Strict Primary Test vs Sensitivity 413'}
                    </h3>
                    <p className="mt-1 text-xs" style={{ color: 'var(--ink-secondary)' }}>
                      {t.scopeRibbon.nonAdditivity}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr
                          className="border-b"
                          style={{ borderColor: 'var(--border-hairline)' }}
                        >
                          <th className="py-2.5 pr-4 font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'Tahap Penyaringan' : 'Evaluation Stage'}
                          </th>
                          <th className="px-4 py-2.5 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {t.scopeRibbon.scopes.strict.name}
                          </th>
                          <th className="py-2.5 pl-4 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {t.scopeRibbon.scopes.sensitivity.name}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          {
                            label: lang === 'id' ? 'Hari kalender (Jan–Nov)' : 'Calendar days (Jan–Nov)',
                            s: formatInt(strictData.summary.calendar, lang),
                            v: formatInt(sensitivityData.summary.calendar, lang),
                          },
                          {
                            label: lang === 'id' ? 'Masukan 16.00 WIB & D−1 lengkap' : 'Complete 16:00 & D−1 inputs',
                            s: formatInt(strictData.summary.inputs, lang),
                            v: formatInt(sensitivityData.summary.inputs, lang),
                          },
                          {
                            label: lang === 'id' ? 'Masuk sasaran awal (D−1 ≤ P90)' : 'At-risk onset eligible (D−1 ≤ P90)',
                            s: formatInt(strictData.summary.at_risk, lang),
                            v: formatInt(sensitivityData.summary.at_risk, lang),
                          },
                          {
                            label: lang === 'id' ? 'Malam terverifikasi penuh (8/8 slot)' : 'Verified complete nights (8/8 slots)',
                            s: formatInt(strictData.summary.verified, lang),
                            v: formatInt(sensitivityData.summary.verified, lang),
                            bold: true,
                          },
                          {
                            label: lang === 'id' ? 'Awal episode gerah aktual' : 'Actual episode onsets',
                            s: formatInt(strictData.summary.onsets, lang),
                            v: formatInt(sensitivityData.summary.onsets, lang),
                            onset: true,
                          },
                          {
                            label: lang === 'id' ? 'Jatah pilihan tetap 10%' : '10% fixed-budget quota',
                            s: formatInt(strictData.summary.fixed['10'].k, lang),
                            v: formatInt(sensitivityData.summary.fixed['10'].k, lang),
                          },
                          {
                            label: `${lang === 'id' ? 'Temuan jatah 10%' : '10% hits'} (${ridgeShort} vs ${l2Short})`,
                            s: `${formatInt(strictData.summary.fixed['10'].models.V2.tp, lang)} vs ${formatInt(strictData.summary.fixed['10'].models.V1_B.tp, lang)}`,
                            v: `${formatInt(sensitivityData.summary.fixed['10'].models.V2.tp, lang)} vs ${formatInt(sensitivityData.summary.fixed['10'].models.V1_B.tp, lang)}`,
                          },
                        ].map((row) => (
                          <tr
                            key={row.label}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <th scope="row" className="py-2.5 pr-4 font-medium">
                              {row.label}
                            </th>
                            <td
                              className={`tabular-nums px-4 py-2.5 text-right ${row.bold || row.onset ? 'font-semibold' : ''}`}
                              style={{ color: row.onset ? 'var(--color-onset)' : undefined }}
                            >
                              {row.s}
                            </td>
                            <td
                              className={`tabular-nums py-2.5 pl-4 text-right ${row.bold || row.onset ? 'font-semibold' : ''}`}
                              style={{ color: row.onset ? 'var(--color-onset)' : undefined }}
                            >
                              {row.v}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <ThermalStrip334
                  scope={scope}
                  scopeData={scopeData}
                  lang={lang}
                  onSelectDate={onSelectDate}
                />
              </div>
            </section>

            {/* ===================================================================== */}
            {/* CHAPTER 03                                                            */}
            {/* ===================================================================== */}
            <section id="chapter-3" className="scroll-mt-24 space-y-8">
              <div className="max-w-[720px] space-y-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="tabular-nums">03</span>
                  <span>·</span>
                  <span>
                    {lang === 'id'
                      ? 'Dua Pendekatan Pemodelan & Duel Keputusan'
                      : 'Two Modeling Approaches & Decision Duel'}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-semibold leading-snug sm:text-4xl">
                  {t.monograph.chapters[1]?.title}
                </h2>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {t.monograph.chapters[3]?.summary}
                </p>

                {/* Two Von Restorff Approach Slabs */}
                <div className="grid gap-4 pt-2 sm:grid-cols-2">
                  <div
                    className="optical-glass-slab rounded-[22px] p-5"
                    style={{ borderTop: `2.5px solid ${l2Color}` }}
                  >
                    <div
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: l2Color }}
                    >
                      {lang === 'id' ? 'Klasifikasi Langsung' : 'Direct Probability'}
                    </div>
                    <h3 className="font-editorial mt-1 text-lg font-semibold">{l2Full}</h3>
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {l2Approach}
                    </p>
                    <div className="specular-divider my-3" />
                    <div className="tabular-nums text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {lang === 'id'
                        ? `Latih 2019–2022 · Validasi maju 2023–2025: ${formatInt(devPooled.l2Tp, lang)}/${formatInt(devPooled.k, lang)} jatah 10%`
                        : `Train 2019–2022 · Forward 2023–2025: ${formatInt(devPooled.l2Tp, lang)}/${formatInt(devPooled.k, lang)} at 10%`}
                    </div>
                  </div>

                  <div
                    className="optical-glass-slab rounded-[22px] p-5"
                    style={{ borderTop: `2.5px solid ${ridgeColor}` }}
                  >
                    <div
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: ridgeColor }}
                    >
                      {lang === 'id' ? 'Estimasi THI + Kalibrasi' : 'Continuous THI + Calibration'}
                    </div>
                    <h3 className="font-editorial mt-1 text-lg font-semibold">{ridgeFull}</h3>
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                      {ridgeApproach}
                    </p>
                    <div className="specular-divider my-3" />
                    <div className="tabular-nums text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                      {lang === 'id'
                        ? `Latih 2019–2025 (1.933 malam) · Validasi maju 2023–2025: ${formatInt(devPooled.ridgeTp, lang)}/${formatInt(devPooled.k, lang)} jatah 10%`
                        : `Train 2019–2025 (1,933 nights) · Forward 2023–2025: ${formatInt(devPooled.ridgeTp, lang)}/${formatInt(devPooled.k, lang)} at 10%`}
                    </div>
                  </div>
                </div>

                {/* Top 3 Standardized Predictors (Borderless editorial strip) */}
                <div className="optical-glass-slab rounded-[22px] p-5 text-xs">
                  <div className="mb-3 font-semibold" style={{ color: 'var(--ink-primary)' }}>
                    {lang === 'id'
                      ? 'Tiga Bobot Terstandar Terbesar dari 37 Prediktor Lokal (Non-Kausal)'
                      : 'Top 3 Standardized Weights Across 37 Local Predictors (Non-Causal)'}
                  </div>
                  <div className="grid gap-4 sm:grid-cols-3">
                    {top3Predictors.map((pred) => {
                      const pMeta = t.predictors[pred.feature];
                      return (
                        <div key={pred.feature}>
                          <div className="font-medium" style={{ color: 'var(--ink-secondary)' }}>
                            {pMeta ? pMeta.label : pred.feature}
                          </div>
                          <div className="tabular-nums mt-0.5 text-lg font-semibold" style={{ color: ridgeColor }}>
                            {formatSignedDelta(pred.coefficient_thi_per_sd, lang, 3)}{' '}
                            <span className="text-[11px] font-normal" style={{ color: 'var(--ink-muted)' }}>
                              THI/SD
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="specular-divider my-3" />
                  <p className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {t.caveats.nonCausalRidge}
                  </p>
                </div>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {t.monograph.chapters[2]?.summary}
                </p>
              </div>

              <div className="max-w-[1120px]">
                <DecisionLensBoard
                  scope={scope}
                  scopeData={scopeData}
                  lang={lang}
                  onSelectDate={onSelectDate}
                />
              </div>
            </section>

            {/* ===================================================================== */}
            {/* CHAPTER 04                                                            */}
            {/* ===================================================================== */}
            <section id="chapter-4" className="scroll-mt-24 space-y-8">
              <div className="max-w-[720px] space-y-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="tabular-nums">04</span>
                  <span>·</span>
                  <span>
                    {lang === 'id'
                      ? 'Studi Kasus Pukul 16.00 WIB & Diagnostik Alokasi'
                      : '16:00 WIB Case Replay & Allocation Diagnostic'}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-semibold leading-snug sm:text-4xl">
                  {t.monograph.chapters[4]?.title}
                </h2>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {t.monograph.chapters[2]?.callout}
                </p>

                <div
                  className="optical-glass-slab flex items-start gap-3 rounded-2xl border-l-4 px-4 py-3.5 text-xs leading-relaxed"
                  style={{
                    borderLeftColor: 'var(--color-warning)',
                    color: 'var(--ink-secondary)',
                  }}
                >
                  <AlertTriangle
                    className="mt-0.5 h-4 w-4 shrink-0"
                    style={{ color: 'var(--color-warning)' }}
                    aria-hidden="true"
                  />
                  <span>
                    {lang === 'id'
                      ? `Catatan metodologis: tanggal ${formatDate('2026-10-01', lang, 'long')} dan ${formatDate('2026-05-15', lang, 'long')} adalah kasus kontras terpilih berdasarkan hasil akhir untuk menunjukkan bagaimana kedua model dapat berbeda arah, bukan bukti keunggulan rata-rata. Pemutar ulang menyeimbangkannya bersama ${formatDate('2026-02-21', lang, 'long')} dan dua kasus alarm keliru (${formatDate('2026-10-16', lang, 'long')} serta ${formatDate('2026-05-22', lang, 'long')}).`
                      : `Methodological disclosure: ${formatDate('2026-10-01', lang, 'long')} and ${formatDate('2026-05-15', lang, 'long')} are outcome-selected contrasts chosen to illustrate opposing divergence rather than average performance. The replay tool balances them alongside ${formatDate('2026-02-21', lang, 'long')} and two opposing false alarms (${formatDate('2026-10-16', lang, 'long')} and ${formatDate('2026-05-22', lang, 'long')}).`}
                  </span>
                </div>
              </div>

              <div className="max-w-[1120px] space-y-8">
                <Replay1600Card
                  scope={scope}
                  scopeData={scopeData}
                  lang={lang}
                  onSelectDate={onSelectDate}
                />

                <div className="max-w-[720px] space-y-4 pt-2">
                  <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {t.monograph.chapters[4]?.summary}
                  </p>
                  <blockquote
                    className="optical-glass-slab rounded-2xl border-l-4 px-5 py-4 text-sm leading-relaxed"
                    style={{
                      borderLeftColor: 'var(--color-model-hybrid)',
                      color: 'var(--ink-primary)',
                    }}
                  >
                    {t.monograph.chapters[4]?.callout}
                  </blockquote>
                </div>

                <AllocationSummaryCard
                  scope={scope}
                  scopeData={scopeData}
                  allocation={meta.allocation}
                  lang={lang}
                  onOpenWorkbenchTab={(tab) => onSwitchMode('workbench', tab)}
                />
              </div>
            </section>

            {/* ===================================================================== */}
            {/* CHAPTER 05                                                            */}
            {/* ===================================================================== */}
            <section id="chapter-5" className="scroll-mt-24 space-y-8">
              <div className="max-w-[720px] space-y-4">
                <div
                  className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em]"
                  style={{ color: 'var(--ink-muted)' }}
                >
                  <span className="tabular-nums">05</span>
                  <span>·</span>
                  <span>
                    {lang === 'id'
                      ? 'Kalibrasi, Ketidakpastian & Keputusan Riset'
                      : 'Calibration, Uncertainty & Research Verdict'}
                  </span>
                </div>

                <h2 className="font-editorial text-2xl font-semibold leading-snug sm:text-4xl">
                  {lang === 'id'
                    ? 'Keandalan Probabilitas Membaik, Namun Bukti 2026 Tetap Terbatas'
                    : 'Probability Calibration Improves, Yet 2026 Evidence Remains Limited'}
                </h2>

                <p className="text-base leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                  {lang === 'id'
                    ? `Pada cakupan aktif (${t.scopeRibbon.scopes[scope].name}, ${formatInt(scopeData.summary.verified, lang)} malam terverifikasi, ${formatInt(scopeData.summary.onsets, lang)} awal episode), ${ridgeFull} menurunkan skor Brier sebesar ${formatPercent(Math.abs(brierRelChange), lang, 1)} dibanding ${l2Full} (${formatNumber(scopeData.summary.metrics.V2.brier, lang, 4)} vs ${formatNumber(scopeData.summary.metrics.V1_B.brier, lang, 4)}) serta menaikkan ROC-AUC (${formatNumber(scopeData.summary.metrics.V2.roc_auc, lang, 3)} vs ${formatNumber(scopeData.summary.metrics.V1_B.roc_auc, lang, 3)}). Meski demikian, rata-rata probabilitas keduanya masih berada di bawah laju kejadian aktual (${formatPercent(scopeData.summary.metrics.V2.prevalence, lang, 1)}).`
                    : `In the active scope (${t.scopeRibbon.scopes[scope].name}, ${formatInt(scopeData.summary.verified, lang)} verified nights, ${formatInt(scopeData.summary.onsets, lang)} onsets), ${ridgeFull} cuts Brier score by ${formatPercent(Math.abs(brierRelChange), lang, 1)} relative to ${l2Full} (${formatNumber(scopeData.summary.metrics.V2.brier, lang, 4)} vs ${formatNumber(scopeData.summary.metrics.V1_B.brier, lang, 4)}) while raising ROC-AUC (${formatNumber(scopeData.summary.metrics.V2.roc_auc, lang, 3)} vs ${formatNumber(scopeData.summary.metrics.V1_B.roc_auc, lang, 3)}). Even so, both models’ mean predicted probabilities stay below observed onset prevalence (${formatPercent(scopeData.summary.metrics.V2.prevalence, lang, 1)}).`}
                </p>
              </div>

              {/* Breakout Calibration & Block Bootstrap Tables */}
              <div className="max-w-[1120px] grid gap-5 lg:grid-cols-12">
                <div className="optical-glass-slab rounded-[24px] p-5 sm:p-6 lg:col-span-5 space-y-4">
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <Scale className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {lang === 'id' ? 'Metrik Probabilitas & Kalibrasi' : 'Probability & Calibration Metrics'}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                          <th className="py-2 pr-3 font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'Metrik' : 'Metric'}
                          </th>
                          <th className="px-3 py-2 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {ridgeShort}
                          </th>
                          <th className="py-2 pl-3 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {l2Short}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {[
                          {
                            label: 'Brier Score ↓',
                            ridgeVal: formatNumber(scopeData.summary.metrics.V2.brier, lang, 4),
                            l2Val: formatNumber(scopeData.summary.metrics.V1_B.brier, lang, 4),
                          },
                          {
                            label: 'ROC-AUC ↑',
                            ridgeVal: formatNumber(scopeData.summary.metrics.V2.roc_auc, lang, 3),
                            l2Val: formatNumber(scopeData.summary.metrics.V1_B.roc_auc, lang, 3),
                          },
                          {
                            label: 'Average Precision ↑',
                            ridgeVal: formatNumber(scopeData.summary.metrics.V2.average_precision, lang, 3),
                            l2Val: formatNumber(scopeData.summary.metrics.V1_B.average_precision, lang, 3),
                          },
                          {
                            label: lang === 'id' ? 'Rata-rata prediksi' : 'Mean prediction',
                            ridgeVal: formatPercent(scopeData.summary.metrics.V2.mean_prediction, lang, 1),
                            l2Val: formatPercent(scopeData.summary.metrics.V1_B.mean_prediction, lang, 1),
                          },
                        ].map((row) => (
                          <tr
                            key={row.label}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <th scope="row" className="py-2.5 pr-3 font-medium">
                              {row.label}
                            </th>
                            <td className="tabular-nums px-3 py-2.5 text-right font-semibold">
                              {row.ridgeVal}
                            </td>
                            <td className="tabular-nums py-2.5 pl-3 text-right">{row.l2Val}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="specular-divider" />
                  <p className="tabular-nums text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {lang === 'id'
                      ? `Pemeriksaan pasca-transisi Apr–Nov (117 malam, 39 awal): ${ridgeShort} menangkap ${formatInt(meta.aprilNovember.budget.models.V2.tp, lang)}/11 pilihan jatah 10% (Brier ${formatNumber(meta.aprilNovember.comparison.V2.metrics.brier, lang, 4)}) vs ${l2Short} ${formatInt(meta.aprilNovember.budget.models.V1_B.tp, lang)}/11 (Brier ${formatNumber(meta.aprilNovember.comparison.V1_B.metrics.brier, lang, 4)}).`
                      : `Post-transition Apr–Nov check (117 nights, 39 onsets): ${ridgeShort} captures ${formatInt(meta.aprilNovember.budget.models.V2.tp, lang)}/11 at 10% budget (Brier ${formatNumber(meta.aprilNovember.comparison.V2.metrics.brier, lang, 4)}) vs ${l2Short} ${formatInt(meta.aprilNovember.budget.models.V1_B.tp, lang)}/11 (Brier ${formatNumber(meta.aprilNovember.comparison.V1_B.metrics.brier, lang, 4)}).`}
                  </p>
                </div>

                <div className="optical-glass-slab rounded-[24px] p-5 sm:p-6 lg:col-span-7 space-y-4">
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--ink-muted)' }}
                  >
                    <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {lang === 'id'
                        ? `Bootstrap Blok (7 / 14 / 28 Hari · ${ridgeShort} − ${l2Short})`
                        : `Block Bootstrap 95% Intervals (7 / 14 / 28 Days · ${ridgeShort} − ${l2Short})`}
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b" style={{ borderColor: 'var(--border-hairline)' }}>
                          <th className="py-2 pr-3 font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'Blok' : 'Block'}
                          </th>
                          <th className="px-3 py-2 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'Selisih Brier' : 'Brier Diff'}
                          </th>
                          <th className="px-3 py-2 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'Delta Jatah 10% (pp)' : '10% Delta (pp)'}
                          </th>
                          <th className="py-2 pl-3 text-right font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                            {lang === 'id' ? 'FP Harian / 100' : 'Daily FP / 100'}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {sortedUncertainty.map((blk) => (
                          <tr
                            key={blk.block_days}
                            className="border-b last:border-b-0"
                            style={{ borderColor: 'var(--border-hairline)' }}
                          >
                            <th scope="row" className="tabular-nums py-2.5 pr-3 font-medium">
                              {formatInt(blk.block_days, lang)} {lang === 'id' ? 'hari' : 'days'}
                            </th>
                            <td
                              className="tabular-nums px-3 py-2.5 text-right font-medium"
                              style={{ color: 'var(--color-verified-ok)' }}
                            >
                              {formatInterval(blk.intervals.brier_change, lang, 4)}
                            </td>
                            <td className="tabular-nums px-3 py-2.5 text-right">
                              {formatInterval(blk.intervals.delta_10, lang, 1)}
                            </td>
                            <td className="tabular-nums py-2.5 pl-3 text-right">
                              {formatInterval(blk.intervals.daily_fp_per100, lang, 2)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="specular-divider" />
                  <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {lang === 'id'
                      ? 'Perbaikan skor Brier konsisten di bawah nol pada seluruh ukuran blok, sedangkan selisih presisi jatah tetap dan laju alarm keliru harian tetap melintasi nol.'
                      : 'Brier error reduction stays strictly below zero across all block lengths, while fixed-budget precision deltas and daily false-alarm rate differences span zero.'}
                  </p>
                </div>
              </div>

              {/* Honest Limitations & Closing Nocturnal Workbench Invitation */}
              <div className="max-w-[720px] space-y-6">
                <div
                  className="optical-glass-slab rounded-[22px] border-l-4 p-5 sm:p-6 space-y-3"
                  style={{ borderLeftColor: 'var(--color-onset)' }}
                >
                  <div
                    className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider"
                    style={{ color: 'var(--color-onset)' }}
                  >
                    <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                    <span>{t.caveats.heading}</span>
                  </div>

                  <ul className="space-y-2.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
                    {[
                      t.caveats.outdoorOnly,
                      t.caveats.historicalOnly,
                      t.caveats.nonAdditiveScopes,
                      t.caveats.monthFilterRule,
                      lang === 'id'
                        ? 'Bukti terbatas (< 50 kejadian awal episode pada kedua cakupan): belum cukup untuk menetapkan satu pemenang operasional tunggal tanpa seri observasi baru bermutu seragam.'
                        : 'Limited evidence (< 50 onset events in both scopes): insufficient to declare an operational winner without a new consistent-quality evaluation series.',
                    ].map((item) => (
                      <li key={item} className="flex items-start gap-2.5">
                        <CheckCircle2
                          className="mt-0.5 h-3.5 w-3.5 shrink-0"
                          style={{ color: 'var(--ink-muted)' }}
                          aria-hidden="true"
                        />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* Closing Smoked-Glass Workbench CTA */}
                <div
                  className="relative overflow-hidden rounded-[24px] p-6 sm:p-7"
                  style={{
                    backgroundColor: '#070C17',
                    color: '#F4F1EA',
                    border: '1px solid rgba(255, 255, 255, 0.14)',
                    borderTopColor: 'rgba(255, 255, 255, 0.28)',
                    boxShadow:
                      '0 24px 60px -16px rgba(0, 0, 0, 0.55), inset 0 1px 0 rgba(255, 255, 255, 0.22)',
                  }}
                >
                  <img
                    src="./assets/atmosphere-silk-mist.png"
                    alt=""
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-30"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0"
                    style={{
                      background:
                        'linear-gradient(155deg, rgba(7, 12, 23, 0.78), rgba(5, 8, 17, 0.92))',
                    }}
                  />

                  <div className="relative z-10">
                    <div
                      className="flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em]"
                      style={{ color: '#94A3B8' }}
                    >
                      <FlaskConical className="h-3.5 w-3.5 text-[#FF8A4C]" aria-hidden="true" />
                      <span>
                        {lang === 'id'
                          ? 'Lanjutkan ke Workbench Analitik'
                          : 'Continue to the Analytical Workbench'}
                      </span>
                    </div>
                    <h3 className="font-editorial mt-2 text-2xl font-semibold">
                      {lang === 'id'
                        ? 'Uji Seluruh 334 Malam, Kurva Kalibrasi, & 28 Audit Kriptografis'
                        : 'Inspect All 334 Nights, Calibration Curves & 28 Cryptographic Audits'}
                    </h3>
                    <p className="mt-2 text-xs leading-relaxed" style={{ color: '#CBD5E1' }}>
                      {lang === 'id'
                        ? `Keputusan riset: pertahankan ${l2Full} dan ${ridgeFull} berdampingan. Buka Workbench untuk menyaring 334 tanggal, memeriksa interval bootstrap 7/14/28 hari, atau mengaudit peralihan kode sumber 223 → 413.`
                        : `Research decision: retain ${l2Full} and ${ridgeFull} side by side. Open the Workbench to filter all 334 dates, examine 7/14/28-day bootstrap intervals, or audit the NOAA 223 → 413 source shift.`}
                    </p>

                    <div className="mt-5 flex flex-wrap gap-2.5">
                      {(
                        [
                          { tab: 'explorer' as const, label: t.workbench.tabs.explorer.label },
                          { tab: 'evaluation' as const, label: t.workbench.tabs.evaluation.label },
                          { tab: 'predictors' as const, label: t.workbench.tabs.predictors.label },
                          { tab: 'audit' as const, label: t.workbench.tabs.audit.label },
                        ] as const
                      ).map((btn, idx) => (
                        <button
                          key={btn.tab}
                          type="button"
                          onClick={() => onSwitchMode('workbench', btn.tab)}
                          className="inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-all hover:opacity-95"
                          style={
                            idx === 0
                              ? {
                                  background:
                                    'linear-gradient(135deg, #F8E8D0 0%, #F4C48E 100%)',
                                  borderColor: 'transparent',
                                  color: '#0A0F1A',
                                }
                              : {
                                  background: 'rgba(255, 255, 255, 0.08)',
                                  borderColor: 'rgba(255, 255, 255, 0.2)',
                                  color: '#F4F1EA',
                                }
                          }
                        >
                          <span>{btn.label}</span>
                          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
