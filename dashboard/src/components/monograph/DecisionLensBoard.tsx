import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, ArrowUpRight } from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatInterval,
  formatNumber,
  formatPercent,
  formatSignedDelta,
} from '../../lib/format';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { BudgetKey, Lang, NightRecord, ScopeId, ScopePayload } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface DecisionLensBoardProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  onSelectDate: (date: string) => void;
}

type LensMode = 'fixed' | 'daily';

const BUDGETS: readonly BudgetKey[] = ['5', '10', '20'];

function getPick(night: NightRecord, model: 'V1_B' | 'V2', budget: BudgetKey): number {
  const key = `pick_${model}_${budget}` as keyof NightRecord;
  const val = night[key];
  return typeof val === 'number' ? val : 0;
}

type BeadGroupId = 'both' | 'extra' | 'lost' | 'missed' | 'fp';

interface BeadGroup {
  id: BeadGroupId;
  label: string;
  items: Array<{
    night: NightRecord;
    subKind: 'both' | 'ridge' | 'l2' | 'missed';
  }>;
}

export function DecisionLensBoard({
  scope,
  scopeData,
  lang,
  onSelectDate,
}: DecisionLensBoardProps) {
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const [lensMode, setLensMode] = useState<LensMode>('fixed');
  const [budget, setBudget] = useState<BudgetKey>('10');
  const [showOriginalCutoff, setShowOriginalCutoff] = useState(false);
  const [hoveredGroup, setHoveredGroup] = useState<BeadGroupId | null>(null);
  const [hoveredNight, setHoveredNight] = useState<NightRecord | null>(null);

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 30 };

  const { summary, nights } = scopeData;
  const l2Full = getModelLabel('V1_B', lang, 'full');
  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeFull = getModelLabel('V2', lang, 'full');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const origLabel = getModelLabel('V1_B_original_threshold', lang, 'full');

  const l2Color = getModelColor('V1_B');
  const ridgeColor = getModelColor('V2');

  const fixedEntry = summary.fixed[budget];
  const bootstrap14 = useMemo(
    () => summary.uncertainty.find((u) => u.block_days === 14) ?? summary.uncertainty[0] ?? null,
    [summary.uncertainty],
  );

  // Compute luminous bead groups directly from scopeData.nights
  const beadGroups = useMemo<BeadGroup[]>(() => {
    const verifiedNights = nights.filter((n) => n.verified);
    const onsets = verifiedNights.filter((n) => n.onset === 1);
    const ordinary = verifiedNights.filter((n) => n.onset === 0);

    const both = onsets.filter(
      (n) => getPick(n, 'V1_B', budget) === 1 && getPick(n, 'V2', budget) === 1,
    );
    const extra = onsets.filter(
      (n) => getPick(n, 'V1_B', budget) !== 1 && getPick(n, 'V2', budget) === 1,
    );
    const lost = onsets.filter(
      (n) => getPick(n, 'V1_B', budget) === 1 && getPick(n, 'V2', budget) !== 1,
    );
    const missed = onsets.filter(
      (n) => getPick(n, 'V1_B', budget) !== 1 && getPick(n, 'V2', budget) !== 1,
    );

    const fpItems: BeadGroup['items'] = [];
    for (const n of ordinary) {
      const pL2 = getPick(n, 'V1_B', budget) === 1;
      const pRidge = getPick(n, 'V2', budget) === 1;
      if (pL2 && pRidge) {
        fpItems.push({ night: n, subKind: 'both' });
      } else if (pRidge) {
        fpItems.push({ night: n, subKind: 'ridge' });
      } else if (pL2) {
        fpItems.push({ night: n, subKind: 'l2' });
      }
    }

    return [
      {
        id: 'both',
        label: lang === 'id' ? 'Tertangkap keduanya' : 'Caught by both',
        items: both.map((night) => ({ night, subKind: 'both' })),
      },
      {
        id: 'extra',
        label: lang === 'id' ? `Hanya ${ridgeShort}` : `${ridgeShort} only`,
        items: extra.map((night) => ({ night, subKind: 'ridge' })),
      },
      {
        id: 'lost',
        label: lang === 'id' ? `Hanya ${l2Short}` : `${l2Short} only`,
        items: lost.map((night) => ({ night, subKind: 'l2' })),
      },
      {
        id: 'missed',
        label: lang === 'id' ? 'Terlewat keduanya' : 'Missed by both',
        items: missed.map((night) => ({ night, subKind: 'missed' })),
      },
      {
        id: 'fp',
        label: lang === 'id' ? 'Alarm keliru' : 'False alarms',
        items: fpItems,
      },
    ];
  }, [budget, l2Short, lang, nights, ridgeShort]);

  // Glowing horizontal CI capsule bar geometry
  const ciDeltaKey = `delta_${budget}` as const;
  const ciBounds = bootstrap14?.intervals[ciDeltaKey] ?? null;
  const ciSvg = useMemo(() => {
    const width = 560;
    const height = 54;
    const pad = { left: 32, right: 32, y: 26 };
    const low = ciBounds ? ciBounds[0] : -20;
    const high = ciBounds ? ciBounds[1] : 25;
    const point = fixedEntry.delta;
    const minDomain = Math.min(-6, low, point) - 4;
    const maxDomain = Math.max(6, high, point) + 4;
    const xScale = scaleLinear().domain([minDomain, maxDomain]).range([pad.left, width - pad.right]);
    return { width, height, pad, xScale, low, high, point };
  }, [ciBounds, fixedEntry.delta]);

  // Daily simulation diverging luminous capsule bars
  const dailyRows = useMemo(() => {
    const base = [
      {
        key: 'V2' as const,
        label: ridgeFull,
        short: ridgeShort,
        color: ridgeColor,
        gradStart: '#FBBF24',
        gradEnd: '#EA580C',
        stats: summary.daily.V2,
      },
      {
        key: 'V1_B' as const,
        label: l2Full,
        short: l2Short,
        color: l2Color,
        gradStart: '#93C5FD',
        gradEnd: '#1D56B8',
        stats: summary.daily.V1_B,
      },
    ];
    if (showOriginalCutoff) {
      return [
        ...base,
        {
          key: 'V1_B_original_threshold' as const,
          label: origLabel,
          short: getModelLabel('V1_B_original_threshold', lang, 'short'),
          color: 'var(--color-model-notd)',
          gradStart: '#CBD5E1',
          gradEnd: '#4B5B70',
          stats: summary.daily.V1_B_original_threshold,
        },
      ];
    }
    return base;
  }, [
    l2Color,
    l2Full,
    l2Short,
    lang,
    origLabel,
    ridgeColor,
    ridgeFull,
    ridgeShort,
    showOriginalCutoff,
    summary.daily,
  ]);

  const dailyChart = useMemo(() => {
    const width = 760;
    const rowHeight = 60;
    const margin = { top: 34, right: 44, bottom: 26, left: 200 };
    const height = margin.top + dailyRows.length * rowHeight + margin.bottom;
    const maxLeft = Math.max(8, ...dailyRows.map((r) => r.stats.fp + r.stats.fn));
    const maxRight = Math.max(8, ...dailyRows.map((r) => r.stats.tp));
    const span = Math.max(maxLeft, maxRight);
    const xScale = scaleLinear()
      .domain([-span * 1.18, span * 1.18])
      .range([margin.left, width - margin.right]);
    return { width, height, rowHeight, margin, xScale, zeroX: xScale(0) };
  }, [dailyRows]);

  const modeToggle = (
    <div
      role="group"
      aria-label={lang === 'id' ? 'Mode evaluasi keputusan' : 'Decision evaluation mode'}
      className="optical-glass-pill inline-flex p-1"
    >
      {(
        [
          {
            id: 'fixed' as const,
            label: lang === 'id' ? 'Jatah Tetap' : 'Fixed Budget',
          },
          {
            id: 'daily' as const,
            label: lang === 'id' ? 'Simulasi Harian 16.00' : 'Daily Sim 16:00',
          },
        ] as const
      ).map((opt) => {
        const selected = lensMode === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={selected}
            onClick={() => setLensMode(opt.id)}
            className="relative rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
            style={{
              color: selected ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            {selected && (
              <motion.span
                layoutId="decision-mode-pill"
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
            <span className="relative z-10">{opt.label}</span>
          </button>
        );
      })}
    </div>
  );

  const accessibleTable =
    lensMode === 'fixed'
      ? {
          caption:
            lang === 'id'
              ? `Perbandingan jatah tetap ${budget}% (${fixedEntry.k} pilihan, ${summary.onsets} awal episode)`
              : `Fixed ${budget}% budget comparison (${fixedEntry.k} picks, ${summary.onsets} onsets)`,
          columns: [
            { key: 'model', label: lang === 'id' ? 'Pendekatan' : 'Approach' },
            { key: 'k', label: lang === 'id' ? 'Pilihan' : 'Picks', align: 'right' as const },
            { key: 'tp', label: lang === 'id' ? 'Tepat (TP)' : 'Hits (TP)', align: 'right' as const },
            { key: 'fp', label: lang === 'id' ? 'Keliru (FP)' : 'False (FP)', align: 'right' as const },
            { key: 'precision', label: lang === 'id' ? 'Presisi' : 'Precision', align: 'right' as const },
            { key: 'recall', label: 'Recall', align: 'right' as const },
          ],
          rows: (['V2', 'V1_B'] as const).map((key) => {
            const st = fixedEntry.models[key];
            return {
              id: key,
              cells: {
                model: getModelLabel(key, lang, 'full'),
                k: formatInt(st.selections, lang),
                tp: formatInt(st.tp, lang),
                fp: formatInt(st.fp, lang),
                precision: formatPercent(st.precision, lang, 1),
                recall: formatPercent(st.recall, lang, 1),
              },
            };
          }),
        }
      : {
          caption:
            lang === 'id'
              ? 'Perbandingan simulasi keputusan harian pukul 16.00 WIB'
              : 'Daily 16:00 WIB signal simulation comparison',
          columns: [
            { key: 'model', label: lang === 'id' ? 'Pendekatan' : 'Approach' },
            { key: 'cutoff', label: lang === 'id' ? 'Ambang P90' : 'Cutoff', align: 'right' as const },
            { key: 'signals', label: lang === 'id' ? 'Total Sinyal' : 'Signals', align: 'right' as const },
            { key: 'tp', label: 'TP', align: 'right' as const },
            { key: 'fp', label: 'FP', align: 'right' as const },
            { key: 'fn', label: 'FN', align: 'right' as const },
            { key: 'precision', label: lang === 'id' ? 'Presisi' : 'Precision', align: 'right' as const },
            { key: 'recall', label: 'Recall', align: 'right' as const },
          ],
          rows: dailyRows.map((row) => ({
            id: row.key,
            cells: {
              model: row.label,
              cutoff: formatNumber(row.stats.cutoff, lang, 5),
              signals: formatInt(row.stats.selections, lang),
              tp: formatInt(row.stats.tp, lang),
              fp: formatInt(row.stats.fp, lang),
              fn: formatInt(row.stats.fn, lang),
              precision: formatPercent(row.stats.precision, lang, 1),
              recall: formatPercent(row.stats.recall, lang, 1),
            },
          })),
        };

  return (
    <ChartCard
      figureNumber="02"
      title={
        lang === 'id'
          ? `Duel Keputusan: ${l2Short} vs ${ridgeShort}`
          : `Decision Duel: ${l2Short} vs ${ridgeShort}`
      }
      subtitle={
        lensMode === 'fixed'
          ? lang === 'id'
            ? `Peringkat retrospektif pada ${formatInt(summary.verified, lang)} malam terverifikasi (${formatInt(summary.onsets, lang)} awal episode). Sentuh atau klik butir cahaya untuk memeriksa tanggal terkait.`
            : `Retrospective top-k ranking across ${formatInt(summary.verified, lang)} verified nights (${formatInt(summary.onsets, lang)} onsets). Hover or click any luminous bead to inspect that night.`
          : lang === 'id'
            ? `Sinyal harian saat skor 16.00 WIB melampaui ambang kuantil 90% validasi maju pada ${formatInt(summary.verified, lang)} malam terverifikasi.`
            : `Daily 16:00 WIB triggers above each model's forward-validation 90th-percentile cutoff across ${formatInt(summary.verified, lang)} verified nights.`
      }
      scope={scope}
      lang={lang}
      sourceNote={`${l2Short} vs ${ridgeShort} · ${formatInt(summary.verified, lang)} ${lang === 'id' ? 'malam' : 'nights'}`}
      headerAction={modeToggle}
      accessibleTable={accessibleTable}
      footerNote={
        scope === 'strict'
          ? lang === 'id'
            ? 'Bukti terbatas (hanya 1 awal episode).'
            : 'Limited evidence (1 onset event only).'
          : lang === 'id'
            ? 'Interval kepercayaan menggunakan bootstrap blok 14 hari (2.000 ulangan).'
            : 'Intervals use 14-day moving block bootstrap (2,000 resamples).'
      }
    >
      {lensMode === 'fixed' ? (
        <div className="space-y-6">
          {/* Elastic Budget Selector + Denominator Context */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                {lang === 'id' ? 'Jatah pilihan:' : 'Selection quota:'}
              </span>
              <div
                role="group"
                aria-label={lang === 'id' ? 'Pilih persentase jatah' : 'Select budget percentage'}
                className="optical-glass-pill inline-flex p-1"
              >
                {BUDGETS.map((b) => {
                  const selected = budget === b;
                  return (
                    <button
                      key={b}
                      type="button"
                      aria-pressed={selected}
                      onClick={() => setBudget(b)}
                      className="relative tabular-nums rounded-full px-3.5 py-1 text-xs font-semibold transition-colors"
                      style={{
                        color: selected ? 'var(--ink-primary)' : 'var(--ink-muted)',
                      }}
                    >
                      {selected && (
                        <motion.span
                          layoutId="budget-pill"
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
                      <span className="relative z-10">{b}%</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <span className="tabular-nums text-xs" style={{ color: 'var(--ink-muted)' }}>
              {lang === 'id'
                ? `${formatInt(fixedEntry.k, lang)} pilihan terbaik · ${formatInt(summary.onsets, lang)} awal episode`
                : `Top ${formatInt(fixedEntry.k, lang)} picks · ${formatInt(summary.onsets, lang)} onsets`}
            </span>
          </div>

          {/* Side-by-Side Von Restorff Optical Glass Model Slabs with Liquid-Fill Bars */}
          <div className="grid gap-4 md:grid-cols-2">
            {(
              [
                {
                  key: 'V1_B' as const,
                  title: l2Full,
                  color: l2Color,
                  barBg: 'linear-gradient(90deg, #1D56B8 0%, #6BA6FF 100%)',
                  rimGlow: 'rgba(107, 166, 255, 0.35)',
                },
                {
                  key: 'V2' as const,
                  title: ridgeFull,
                  color: ridgeColor,
                  barBg: 'linear-gradient(90deg, #B84A14 0%, #FF8A4C 100%)',
                  rimGlow: 'rgba(255, 138, 76, 0.35)',
                },
              ] as const
            ).map((m) => {
              const stats = fixedEntry.models[m.key];
              const recallPct = Math.min(100, Math.max(0, stats.recall * 100));
              return (
                <div
                  key={m.key}
                  className="rounded-2xl p-4 sm:p-5"
                  style={{
                    background: 'var(--bg-subtle)',
                    border: '1px solid var(--border-hairline)',
                    borderTop: `2px solid ${m.color}`,
                    boxShadow: `inset 0 1px 0 ${m.rimGlow}`,
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-full"
                        style={{ backgroundColor: m.color, boxShadow: `0 0 8px ${m.color}` }}
                        aria-hidden="true"
                      />
                      <span className="text-sm font-semibold">{m.title}</span>
                    </div>
                    <span className="tabular-nums text-xs" style={{ color: 'var(--ink-muted)' }}>
                      {formatInt(stats.selections, lang)} {lang === 'id' ? 'pilihan' : 'picks'}
                    </span>
                  </div>

                  {/* Oversized Hit Counter */}
                  <div className="mt-3 flex items-baseline gap-2">
                    <span className="tabular-nums text-3xl font-semibold tracking-tight sm:text-4xl">
                      {formatInt(stats.tp, lang)}
                    </span>
                    <span className="tabular-nums text-sm" style={{ color: 'var(--ink-muted)' }}>
                      / {formatInt(summary.onsets, lang)}{' '}
                      {lang === 'id' ? 'awal episode tertangkap' : 'onsets caught'}
                    </span>
                  </div>

                  {/* Elastic Liquid-Fill Horizontal Bar with Specular Meniscus */}
                  <div
                    className="relative mt-3.5 h-3 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: 'var(--bg-canvas)' }}
                  >
                    <motion.div
                      initial={shouldReduceMotion ? false : { width: 0 }}
                      animate={{ width: `${recallPct}%` }}
                      transition={springTransition}
                      className="relative h-full rounded-full"
                      style={{
                        background: m.barBg,
                        boxShadow: `0 0 12px ${m.rimGlow}`,
                      }}
                    >
                      {recallPct > 2 && (
                        <span
                          aria-hidden="true"
                          className="absolute top-0.5 right-0.5 bottom-0.5 w-1 rounded-full bg-white/80"
                        />
                      )}
                    </motion.div>
                  </div>

                  {/* Clean Tabular Precision / Recall / FP */}
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span style={{ color: 'var(--ink-secondary)' }}>
                      {lang === 'id' ? 'Presisi' : 'Precision'}{' '}
                      <strong className="tabular-nums font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {formatPercent(stats.precision, lang, 1)}
                      </strong>
                    </span>
                    <span style={{ color: 'var(--ink-secondary)' }}>
                      Recall{' '}
                      <strong className="tabular-nums font-semibold" style={{ color: 'var(--ink-primary)' }}>
                        {formatPercent(stats.recall, lang, 1)}
                      </strong>
                    </span>
                    <span style={{ color: 'var(--ink-muted)' }}>
                      {formatInt(stats.fp, lang)} {lang === 'id' ? 'alarm keliru' : 'false alarms'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Interactive Luminous Circular Bead Strips */}
          <div className="space-y-3.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span
                className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                style={{ color: 'var(--ink-muted)' }}
              >
                {lang === 'id'
                  ? 'Butir Malam Terpilih & Awal Episode (1 butir = 1 malam)'
                  : 'Luminous Night Beads (1 bead = 1 verified night)'}
              </span>

              {hoveredNight ? (
                <button
                  type="button"
                  onClick={() => onSelectDate(hoveredNight.date)}
                  className="tabular-nums inline-flex items-center gap-1 text-xs font-medium underline decoration-dotted underline-offset-4"
                  style={{ color: 'var(--ink-primary)' }}
                >
                  <span>
                    {formatDate(hoveredNight.date, lang, 'long')} · THI{' '}
                    {formatNumber(hoveredNight.target, lang, 2)} (P90{' '}
                    {formatNumber(hoveredNight.threshold, lang, 2)}) · {ridgeShort}{' '}
                    {formatNumber(hoveredNight.V2, lang, 2)} vs {l2Short}{' '}
                    {formatNumber(hoveredNight.V1_B, lang, 2)}
                  </span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  {lang === 'id'
                    ? 'Arahkan kursor atau klik butir untuk membuka Night Inspector'
                    : 'Hover or click any bead to open Night Inspector'}
                </span>
              )}
            </div>

            <div className="space-y-2.5">
              {beadGroups.map((group) => {
                const dimmed = hoveredGroup !== null && hoveredGroup !== group.id;
                return (
                  <div
                    key={group.id}
                    onMouseEnter={() => setHoveredGroup(group.id)}
                    onMouseLeave={() => setHoveredGroup(null)}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 py-1 transition-opacity duration-150"
                    style={{ opacity: dimmed ? 0.32 : 1 }}
                  >
                    <div className="w-48 shrink-0 text-xs font-medium" style={{ color: 'var(--ink-secondary)' }}>
                      <span>{group.label}</span>{' '}
                      <span className="tabular-nums" style={{ color: 'var(--ink-muted)' }}>
                        ({formatInt(group.items.length, lang)})
                      </span>
                    </div>

                    <div className="flex flex-1 flex-wrap items-center gap-2">
                      {group.items.length === 0 ? (
                        <span className="tabular-nums text-xs" style={{ color: 'var(--ink-muted)' }}>
                          —
                        </span>
                      ) : (
                        group.items.map(({ night, subKind }) => {
                          const isActive = hoveredNight?.date === night.date;
                          let bg = 'transparent';
                          let border = '1.5px solid var(--color-onset)';
                          let glow = 'none';

                          if (group.id === 'both') {
                            bg = 'linear-gradient(135deg, #FB923C, #EF4444)';
                            border = '1px solid rgba(255, 255, 255, 0.7)';
                            glow = '0 0 10px rgba(248, 113, 113, 0.55)';
                          } else if (group.id === 'extra') {
                            bg = ridgeColor;
                            border = '1px solid rgba(255, 255, 255, 0.55)';
                            glow = `0 0 10px ${ridgeColor}`;
                          } else if (group.id === 'lost') {
                            bg = l2Color;
                            border = '1px solid rgba(255, 255, 255, 0.55)';
                            glow = `0 0 10px ${l2Color}`;
                          } else if (group.id === 'missed') {
                            bg = 'var(--color-onset-bg)';
                            border = '1.5px solid var(--color-onset)';
                          } else if (group.id === 'fp') {
                            bg =
                              subKind === 'both'
                                ? 'var(--color-fp)'
                                : subKind === 'ridge'
                                  ? 'rgba(255, 138, 76, 0.25)'
                                  : 'rgba(107, 166, 255, 0.25)';
                            border =
                              subKind === 'both'
                                ? '1px solid rgba(255, 255, 255, 0.5)'
                                : subKind === 'ridge'
                                  ? `1.5px solid ${ridgeColor}`
                                  : `1.5px solid ${l2Color}`;
                            glow = subKind === 'both' ? '0 0 8px rgba(251, 191, 36, 0.45)' : 'none';
                          }

                          return (
                            <motion.button
                              key={night.date}
                              type="button"
                              whileHover={shouldReduceMotion ? undefined : { scale: 1.35 }}
                              whileTap={shouldReduceMotion ? undefined : { scale: 0.92 }}
                              onMouseEnter={() => setHoveredNight(night)}
                              onFocus={() => setHoveredNight(night)}
                              onClick={() => onSelectDate(night.date)}
                              aria-label={`${formatDate(night.date, lang, 'long')} · ${group.label}`}
                              title={`${formatDate(night.date, lang, 'long')} · THI ${formatNumber(night.target, lang, 2)} (P90 ${formatNumber(night.threshold, lang, 2)})`}
                              className="h-3 w-3 rounded-full transition-transform focus:outline-none"
                              style={{
                                background: bg,
                                border,
                                boxShadow: isActive ? `0 0 0 3px var(--focus-ring)` : glow,
                              }}
                            />
                          );
                        })
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Sleek Glowing Horizontal CI Capsule Bar (Zero Inner Box Borders) */}
          <div className="specular-divider" />
          <div className="grid items-center gap-4 md:grid-cols-12">
            <div className="md:col-span-5">
              <div className="text-xs font-semibold" style={{ color: 'var(--ink-secondary)' }}>
                {lang === 'id'
                  ? `Selisih Bersih Presisi (${ridgeShort} − ${l2Short})`
                  : `Net Precision Delta (${ridgeShort} − ${l2Short})`}
              </div>
              <div className="tabular-nums mt-0.5 text-2xl font-semibold">
                {formatSignedDelta(fixedEntry.delta, lang, 1, ' pp')}
              </div>
              <p className="tabular-nums mt-1 text-xs" style={{ color: 'var(--ink-muted)' }}>
                {lang === 'id'
                  ? `IK 95% blok 14 hari: ${formatInterval(ciBounds, lang, 1, ' pp')} (melintasi nol; belum konklusif).`
                  : `14-day block 95% CI: ${formatInterval(ciBounds, lang, 1, ' pp')} (spans zero; inconclusive).`}
              </p>
            </div>

            <div className="md:col-span-7">
              <svg
                viewBox={`0 0 ${ciSvg.width} ${ciSvg.height}`}
                className="w-full overflow-visible"
                role="img"
                aria-label={
                  lang === 'id'
                    ? `Kapsul interval kepercayaan bootstrap blok 14 hari untuk selisih jatah ${budget}%`
                    : `14-day block bootstrap 95% CI capsule for ${budget}% budget precision delta`
                }
              >
                <defs>
                  <linearGradient id={`ci-grad-${uid}`} x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={l2Color} />
                    <stop offset="50%" stopColor="#CBD5E1" />
                    <stop offset="100%" stopColor={ridgeColor} />
                  </linearGradient>
                </defs>

                {/* Track */}
                <line
                  x1={ciSvg.pad.left}
                  x2={ciSvg.width - ciSvg.pad.right}
                  y1={ciSvg.pad.y}
                  y2={ciSvg.pad.y}
                  stroke="var(--border-hairline)"
                  strokeWidth={6}
                  strokeLinecap="round"
                />

                {/* Zero Spine */}
                <line
                  x1={ciSvg.xScale(0)}
                  x2={ciSvg.xScale(0)}
                  y1={8}
                  y2={42}
                  stroke="var(--ink-muted)"
                  strokeWidth={1.25}
                  strokeDasharray="3 3"
                />
                <text
                  x={ciSvg.xScale(0)}
                  y={52}
                  textAnchor="middle"
                  fontSize={9.5}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-muted)"
                >
                  0
                </text>

                {/* Glowing 95% CI Capsule */}
                <line
                  x1={ciSvg.xScale(ciSvg.low)}
                  x2={ciSvg.xScale(ciSvg.high)}
                  y1={ciSvg.pad.y}
                  y2={ciSvg.pad.y}
                  stroke={`url(#ci-grad-${uid})`}
                  strokeWidth={8}
                  strokeLinecap="round"
                />

                {/* Point Estimate Marker */}
                <circle
                  cx={ciSvg.xScale(ciSvg.point)}
                  cy={ciSvg.pad.y}
                  r={5.5}
                  fill="var(--bg-surface)"
                  stroke="var(--ink-primary)"
                  strokeWidth={2.2}
                />

                <text
                  x={ciSvg.xScale(ciSvg.low)}
                  y={12}
                  textAnchor="middle"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {formatSignedDelta(ciSvg.low, lang, 1)}
                </text>
                <text
                  x={ciSvg.xScale(ciSvg.high)}
                  y={12}
                  textAnchor="middle"
                  fontSize={10}
                  fontFamily="var(--font-mono)"
                  fill="var(--ink-secondary)"
                >
                  {formatSignedDelta(ciSvg.high, lang, 1)}
                </text>
              </svg>
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-5">
          {/* Daily Cutoff Toggle */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              className="optical-glass-pill inline-flex cursor-pointer items-center gap-2 px-3.5 py-1.5 text-xs font-medium"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <input
                type="checkbox"
                checked={showOriginalCutoff}
                onChange={(e) => setShowOriginalCutoff(e.target.checked)}
                className="h-3.5 w-3.5 rounded"
              />
              <span>
                {lang === 'id'
                  ? `Bandingkan ${origLabel} (${formatNumber(summary.daily.V1_B_original_threshold.cutoff, lang, 4)})`
                  : `Compare ${origLabel} (${formatNumber(summary.daily.V1_B_original_threshold.cutoff, lang, 4)})`}
              </span>
            </label>

            <span className="tabular-nums text-xs" style={{ color: 'var(--ink-muted)' }}>
              {lang === 'id'
                ? `Ambang sinyal: ${ridgeShort} ${formatNumber(summary.daily.V2.cutoff, lang, 5)} vs ${l2Short} ${formatNumber(summary.daily.V1_B.cutoff, lang, 5)}`
                : `Daily cutoffs: ${ridgeShort} ${formatNumber(summary.daily.V2.cutoff, lang, 5)} vs ${l2Short} ${formatNumber(summary.daily.V1_B.cutoff, lang, 5)}`}
            </span>
          </div>

          {/* Diverging Luminous Capsule Bar Chart */}
          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${dailyChart.width} ${dailyChart.height}`}
              className="min-w-[600px] w-full"
              role="img"
              aria-label={
                lang === 'id'
                  ? 'Diagram batang divergen hasil simulasi harian pukul 16.00 WIB'
                  : 'Diverging luminous bar chart of 16:00 WIB daily signal outcomes'
              }
            >
              <defs>
                {dailyRows.map((row) => (
                  <linearGradient
                    key={`grad-${row.key}`}
                    id={`daily-grad-${row.key}-${uid}`}
                    x1="0"
                    y1="0"
                    x2="1"
                    y2="0"
                  >
                    <stop offset="0%" stopColor={row.gradEnd} />
                    <stop offset="100%" stopColor={row.gradStart} />
                  </linearGradient>
                ))}
              </defs>

              <text
                x={dailyChart.zeroX - 12}
                y={18}
                textAnchor="end"
                fontSize={10}
                fontWeight={600}
                fontFamily="var(--font-sans)"
                fill="var(--ink-muted)"
              >
                ← {lang === 'id' ? 'Alarm Keliru (FP) & Terlewat (FN)' : 'False Alarms (FP) & Missed (FN)'}
              </text>
              <text
                x={dailyChart.zeroX + 12}
                y={18}
                textAnchor="start"
                fontSize={10}
                fontWeight={600}
                fontFamily="var(--font-sans)"
                fill="var(--ink-primary)"
              >
                {lang === 'id' ? 'Temuan Tepat (TP)' : 'True Onset Hits (TP)'} →
              </text>

              <line
                x1={dailyChart.zeroX}
                x2={dailyChart.zeroX}
                y1={dailyChart.margin.top - 4}
                y2={dailyChart.height - dailyChart.margin.bottom + 4}
                stroke="var(--border-strong)"
                strokeWidth={1.5}
              />

              {dailyRows.map((row, idx) => {
                const yMid =
                  dailyChart.margin.top + idx * dailyChart.rowHeight + dailyChart.rowHeight / 2;
                const barH = 18;
                const barY = yMid - barH / 2;

                const tpWidth = Math.max(0, dailyChart.xScale(row.stats.tp) - dailyChart.zeroX);
                const fpWidth = Math.max(0, dailyChart.zeroX - dailyChart.xScale(-row.stats.fp));
                const fnWidth = Math.max(0, dailyChart.zeroX - dailyChart.xScale(-row.stats.fn));

                return (
                  <g key={row.key}>
                    <text
                      x={dailyChart.margin.left - 14}
                      y={yMid - 4}
                      textAnchor="end"
                      fontSize={12}
                      fontWeight={600}
                      fontFamily="var(--font-sans)"
                      fill="var(--ink-primary)"
                    >
                      {row.short}
                    </text>
                    <text
                      x={dailyChart.margin.left - 14}
                      y={yMid + 12}
                      textAnchor="end"
                      fontSize={10}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      {formatNumber(row.stats.cutoff, lang, 5)} · {formatInt(row.stats.selections, lang)}{' '}
                      {lang === 'id' ? 'sinyal' : 'signals'}
                    </text>

                    {/* FN capsule (outer left) */}
                    {row.stats.fn > 0 && (
                      <g>
                        <rect
                          x={dailyChart.zeroX - fpWidth - fnWidth}
                          y={barY}
                          width={fnWidth}
                          height={barH}
                          rx={6}
                          fill="var(--color-onset-bg)"
                          stroke="var(--color-onset)"
                          strokeWidth={1.1}
                          strokeDasharray="3 2"
                        />
                        <text
                          x={dailyChart.zeroX - fpWidth - fnWidth - 7}
                          y={yMid + 3.5}
                          textAnchor="end"
                          fontSize={10}
                          fontFamily="var(--font-mono)"
                          fill="var(--color-onset)"
                        >
                          FN {formatInt(row.stats.fn, lang)}
                        </text>
                      </g>
                    )}

                    {/* FP capsule (inner left) */}
                    {row.stats.fp > 0 && (
                      <g>
                        <rect
                          x={dailyChart.zeroX - fpWidth}
                          y={barY}
                          width={fpWidth}
                          height={barH}
                          rx={6}
                          fill="var(--color-fp-bg)"
                          stroke="var(--color-fp)"
                          strokeWidth={1.25}
                        />
                        {fpWidth >= 30 && (
                          <text
                            x={dailyChart.zeroX - fpWidth / 2}
                            y={yMid + 3.5}
                            textAnchor="middle"
                            fontSize={10}
                            fontWeight={600}
                            fontFamily="var(--font-mono)"
                            fill="var(--color-fp)"
                          >
                            FP {formatInt(row.stats.fp, lang)}
                          </text>
                        )}
                      </g>
                    )}

                    {/* TP liquid capsule (right) */}
                    {row.stats.tp > 0 && (
                      <>
                        <rect
                          x={dailyChart.zeroX}
                          y={barY}
                          width={tpWidth}
                          height={barH}
                          rx={6}
                          fill={`url(#daily-grad-${row.key}-${uid})`}
                        />
                        {tpWidth > 8 && (
                          <rect
                            x={dailyChart.zeroX + tpWidth - 4.5}
                            y={barY + 3}
                            width={2.5}
                            height={barH - 6}
                            rx={1.25}
                            fill="rgba(255,255,255,0.78)"
                          />
                        )}
                      </>
                    )}

                    <text
                      x={dailyChart.zeroX + tpWidth + 10}
                      y={yMid + 3.5}
                      textAnchor="start"
                      fontSize={10.5}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-primary)"
                    >
                      TP {formatInt(row.stats.tp, lang)} · {formatPercent(row.stats.precision, lang, 1)} P /{' '}
                      {formatPercent(row.stats.recall, lang, 1)} R
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          <div className="specular-divider" />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
            <span className="tabular-nums">
              {lang === 'id'
                ? `IK 95% blok 14 hari per 100 malam (${ridgeShort} − ${l2Short}): selisih alarm keliru ${formatInterval(bootstrap14?.intervals.daily_fp_per100, lang, 2)} · selisih terlewat ${formatInterval(bootstrap14?.intervals.daily_fn_per100, lang, 2)}`
                : `14-day block 95% CI per 100 nights (${ridgeShort} − ${l2Short}): false-alarm diff ${formatInterval(bootstrap14?.intervals.daily_fp_per100, lang, 2)} · missed diff ${formatInterval(bootstrap14?.intervals.daily_fn_per100, lang, 2)}`}
            </span>
            {scope === 'strict' && (
              <span className="inline-flex items-center gap-1" style={{ color: 'var(--color-warning)' }}>
                <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {lang === 'id'
                    ? 'Presisi bernilai kosong saat 0 sinyal.'
                    : 'Precision is undefined at 0 signals.'}
                </span>
              </span>
            )}
          </div>
        </div>
      )}
    </ChartCard>
  );
}
