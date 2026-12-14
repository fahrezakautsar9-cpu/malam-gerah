import { useId, useMemo, useState } from 'react';
import { scaleBand } from 'd3-scale';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertTriangle, ArrowUpRight, Info } from 'lucide-react';
import { formatDate, formatInt, formatMonthName, formatNumber } from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { CoverageMonthRow, Lang, NightRecord, ScopeId, ScopePayload } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface ThermalStrip334Props {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  onSelectDate: (date: string) => void;
}

type OverlayMode = 'budget10' | 'daily';

type DayCategory =
  | 'onset_both'
  | 'onset_ridge'
  | 'onset_l2'
  | 'onset_missed'
  | 'continuation'
  | 'ordinary'
  | 'incomplete_target'
  | 'ineligible';

interface ParsedDayCell {
  night: NightRecord;
  month: number;
  day: number;
  category: DayCategory;
}

function classifyDay(night: NightRecord, overlay: OverlayMode): DayCategory {
  if (night.verified && night.onset === 1) {
    const l2Hit =
      overlay === 'budget10' ? night.pick_V1_B_10 === 1 : night.signal_V1_B === 1;
    const ridgeHit =
      overlay === 'budget10' ? night.pick_V2_10 === 1 : night.signal_V2 === 1;
    if (l2Hit && ridgeHit) {
      return 'onset_both';
    }
    if (ridgeHit) {
      return 'onset_ridge';
    }
    if (l2Hit) {
      return 'onset_l2';
    }
    return 'onset_missed';
  }
  if (!night.verified && night.hot === 1 && night.onset !== 1) {
    return 'continuation';
  }
  if (night.verified && night.hot === 0) {
    return 'ordinary';
  }
  if (night.inputs && night.risk && !night.verified) {
    return 'incomplete_target';
  }
  return 'ineligible';
}

function getStatusDescription(night: NightRecord, lang: Lang): string {
  const s = COPY[lang].inspector.statuses;
  if (!night.inputs) {
    return s.missingInputs;
  }
  if (!night.risk) {
    if (night.hot === 1) {
      return lang === 'id'
        ? 'Lanjutan malam gerah (bukan sasaran awal)'
        : 'Hot episode continuation (outside onset target)';
    }
    return s.afterHotNight;
  }
  if (!night.verified) {
    return s.unverifiedTarget;
  }
  if (night.onset === 1) {
    return s.onset;
  }
  return s.verifiedOrdinary;
}

function formatMonthTally(cov: CoverageMonthRow, lang: Lang): string {
  if (cov.verified === 0) {
    return lang === 'id' ? '0 malam' : '0 nights';
  }
  const nightsLabel = lang === 'id' ? 'malam' : 'nights';
  const onsetsLabel = lang === 'id' ? 'awal' : cov.events === 1 ? 'onset' : 'onsets';
  return `${formatInt(cov.verified, lang)} ${nightsLabel} · ${formatInt(cov.events, lang)} ${onsetsLabel}`;
}

export function ThermalStrip334({ scope, scopeData, lang, onSelectDate }: ThermalStrip334Props) {
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');
  const [selectedMonth, setSelectedMonth] = useState<number | 'all'>('all');
  const [overlay, setOverlay] = useState<OverlayMode>('budget10');
  const [activeDate, setActiveDate] = useState<string | null>(() =>
    scope === 'strict' ? '2026-02-21' : '2026-10-01',
  );

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');
  const l2Color = getModelColor('V1_B');
  const ridgeColor = getModelColor('V2');

  const springTransition = shouldReduceMotion
    ? { duration: 0 }
    : { type: 'spring' as const, stiffness: 420, damping: 30 };

  const months = useMemo(() => [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11], []);
  const days = useMemo(() => Array.from({ length: 31 }, (_, i) => i + 1), []);

  const parsedCells = useMemo<ParsedDayCell[]>(() => {
    return scopeData.nights.map((night) => {
      const parts = night.date.split('-');
      const month = Number(parts[1] ?? 1);
      const day = Number(parts[2] ?? 1);
      return {
        night,
        month,
        day,
        category: classifyDay(night, overlay),
      };
    });
  }, [overlay, scopeData.nights]);

  const cellByDate = useMemo(() => {
    const map = new Map<string, ParsedDayCell>();
    for (const c of parsedCells) {
      map.set(c.night.date, c);
    }
    return map;
  }, [parsedCells]);

  const activeCell = useMemo(() => {
    if (activeDate && cellByDate.has(activeDate)) {
      return cellByDate.get(activeDate) ?? null;
    }
    return parsedCells.find((c) => c.night.verified && c.night.onset === 1) ?? parsedCells[0] ?? null;
  }, [activeDate, cellByDate, parsedCells]);

  const coverageByMonth = useMemo(() => {
    const map = new Map<number, CoverageMonthRow>();
    for (const row of scopeData.coverage) {
      map.set(row.month, row);
    }
    return map;
  }, [scopeData.coverage]);

  const activeMonthCoverage = useMemo(() => {
    if (selectedMonth === 'all') {
      return null;
    }
    return coverageByMonth.get(selectedMonth) ?? null;
  }, [coverageByMonth, selectedMonth]);

  const svgLayout = useMemo(() => {
    const width = 920;
    const height = 344;
    const margin = { top: 44, right: 138, bottom: 18, left: 52 };

    const xScale = scaleBand<number>()
      .domain(days)
      .range([margin.left, width - margin.right])
      .paddingInner(0.24)
      .paddingOuter(0.08);

    const yScale = scaleBand<number>()
      .domain(months)
      .range([margin.top, height - margin.bottom])
      .paddingInner(0.28)
      .paddingOuter(0.08);

    const marY = yScale(3) ?? margin.top;
    const marH = yScale.bandwidth();
    const day27X = (xScale(27) ?? margin.left) - xScale.step() * 0.12;
    const aprY = yScale(4) ?? marY + marH;

    return {
      width,
      height,
      margin,
      xScale,
      yScale,
      marY,
      marH,
      day27X,
      aprY,
    };
  }, [days, months]);

  const categoryCounts = useMemo(() => {
    const filtered =
      selectedMonth === 'all'
        ? parsedCells
        : parsedCells.filter((c) => c.month === selectedMonth);
    return {
      onsetBoth: filtered.filter((c) => c.category === 'onset_both').length,
      onsetRidge: filtered.filter((c) => c.category === 'onset_ridge').length,
      onsetL2: filtered.filter((c) => c.category === 'onset_l2').length,
      onsetMissed: filtered.filter((c) => c.category === 'onset_missed').length,
      continuation: filtered.filter((c) => c.category === 'continuation').length,
      ordinary: filtered.filter((c) => c.category === 'ordinary').length,
      incompleteTarget: filtered.filter((c) => c.category === 'incomplete_target').length,
      ineligible: filtered.filter((c) => c.category === 'ineligible').length,
    };
  }, [parsedCells, selectedMonth]);

  const onsetGradId = `strip-onset-grad-${uid}`;
  const contGradId = `strip-cont-grad-${uid}`;
  const ordGradId = `strip-ord-grad-${uid}`;
  const glowId = `strip-glow-${uid}`;

  const headerAction = (
    <div
      role="group"
      aria-label={lang === 'id' ? 'Mode penandaan awal episode' : 'Onset overlay mode'}
      className="optical-glass-pill inline-flex p-1"
    >
      {(
        [
          {
            id: 'budget10' as const,
            label: lang === 'id' ? 'Jatah 10%' : '10% Budget',
          },
          {
            id: 'daily' as const,
            label: lang === 'id' ? 'Sinyal 16.00' : '16:00 Signal',
          },
        ] as const
      ).map((opt) => {
        const selected = overlay === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            aria-pressed={selected}
            onClick={() => setOverlay(opt.id)}
            className="relative rounded-full px-3 py-1 text-xs font-medium transition-colors"
            style={{
              color: selected ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            {selected && (
              <motion.span
                layoutId="thermal-overlay-pill"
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

  return (
    <ChartCard
      figureNumber="01"
      title={
        lang === 'id'
          ? 'Kalender Termal 334 Hari & Peralihan Sumber 27 Maret'
          : '334-Day Thermal Strip & March 27 Source Transition'
      }
      subtitle={
        lang === 'id'
          ? 'Setiap kapsul merepresentasikan satu sore pukul 16.00 WIB sepanjang Januari–November 2026. Klik kapsul mana pun untuk membuka Night Inspector.'
          : 'Each rounded heat-capsule marks one 16:00 WIB afternoon decision across Jan–Nov 2026. Click any capsule to inspect its full record.'
      }
      scope={scope}
      lang={lang}
      sourceNote={`NOAA GHCNh IDU096749-1 · ${formatInt(scopeData.summary.calendar, lang)} ${lang === 'id' ? 'hari' : 'days'}`}
      headerAction={headerAction}
      footerNote={
        lang === 'id'
          ? 'Peringkat jatah tetap 5/10/20% selalu dihitung pada periode penuh.'
          : 'Fixed-budget 5/10/20% rankings are always evaluated over the full period.'
      }
      accessibleTable={{
        caption:
          lang === 'id'
            ? 'Ringkasan cakupan observasi bulanan Jan–Nov 2026'
            : 'Monthly observational coverage summary (Jan–Nov 2026)',
        columns: [
          { key: 'month', label: lang === 'id' ? 'Bulan' : 'Month' },
          { key: 'calendar', label: lang === 'id' ? 'Kalender' : 'Calendar', align: 'right' },
          { key: 'inputs', label: lang === 'id' ? 'Masukan 16.00' : '16:00 Inputs', align: 'right' },
          { key: 'at_risk', label: lang === 'id' ? 'Berisiko Awal' : 'At-Risk', align: 'right' },
          { key: 'verified', label: lang === 'id' ? 'Terverifikasi' : 'Verified', align: 'right' },
          { key: 'events', label: lang === 'id' ? 'Awal Episode' : 'Onsets', align: 'right' },
          {
            key: 'signals_l2',
            label: `${lang === 'id' ? 'Sinyal' : 'Signals'} ${l2Short}`,
            align: 'right',
          },
          {
            key: 'signals_ridge',
            label: `${lang === 'id' ? 'Sinyal' : 'Signals'} ${ridgeShort}`,
            align: 'right',
          },
        ],
        rows: scopeData.coverage.map((row) => ({
          id: `m-${row.month}`,
          cells: {
            month: formatMonthName(row.month, lang, false),
            calendar: formatInt(row.calendar, lang),
            inputs: formatInt(row.inputs, lang),
            at_risk: formatInt(row.at_risk, lang),
            verified: formatInt(row.verified, lang),
            events: formatInt(row.events, lang),
            signals_l2: formatInt(row.signals_V1_B, lang),
            signals_ridge: formatInt(row.signals_V2, lang),
          },
        })),
      }}
    >
      {/* Stretchy Month Filter Pills */}
      <div className="mb-4 space-y-2.5">
        <div
          role="group"
          aria-label={COPY[lang].workbench.filters.monthLabel}
          className="flex flex-wrap items-center gap-1"
        >
          <button
            type="button"
            aria-pressed={selectedMonth === 'all'}
            onClick={() => setSelectedMonth('all')}
            className="relative rounded-full px-3 py-1 text-xs font-medium transition-colors"
            style={{
              color: selectedMonth === 'all' ? 'var(--ink-primary)' : 'var(--ink-muted)',
            }}
          >
            {selectedMonth === 'all' && (
              <motion.span
                layoutId="thermal-month-pill"
                transition={springTransition}
                aria-hidden="true"
                className="absolute inset-0 rounded-full"
                style={{
                  background: 'var(--glass-pill-active-bg)',
                  boxShadow: 'var(--glass-pill-active-shadow)',
                  border: '1px solid var(--border-hairline)',
                  borderTopColor: 'var(--border-specular)',
                }}
              />
            )}
            <span className="relative z-10">{lang === 'id' ? 'Semua' : 'All'}</span>
          </button>

          {months.map((m) => {
            const cov = coverageByMonth.get(m);
            const active = selectedMonth === m;
            return (
              <button
                key={m}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedMonth(m)}
                className="relative inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors"
                style={{
                  color: active ? 'var(--ink-primary)' : 'var(--ink-muted)',
                }}
              >
                {active && (
                  <motion.span
                    layoutId="thermal-month-pill"
                    transition={springTransition}
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full"
                    style={{
                      background: 'var(--glass-pill-active-bg)',
                      boxShadow: 'var(--glass-pill-active-shadow)',
                      border: '1px solid var(--border-hairline)',
                      borderTopColor: 'var(--border-specular)',
                    }}
                  />
                )}
                <span className="relative z-10">{formatMonthName(m, lang, true)}</span>
                {cov && cov.events > 0 && (
                  <span
                    className="tabular-nums relative z-10 h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: 'var(--color-onset)',
                      boxShadow: '0 0 6px var(--color-onset)',
                    }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>

        {/* Calm Non-Rerank Notice */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]" style={{ color: 'var(--ink-muted)' }}>
          <span className="inline-flex items-center gap-1.5">
            <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{COPY[lang].workbench.filters.monthFilterWarning}</span>
          </span>
          {activeMonthCoverage && (
            <span className="tabular-nums font-medium" style={{ color: 'var(--ink-primary)' }}>
              {formatMonthName(activeMonthCoverage.month, lang, false)}:{' '}
              {formatMonthTally(activeMonthCoverage, lang)}
            </span>
          )}
        </div>
      </div>

      {/* Custom SVG 334-Day Tactile Heat-Capsule Strip */}
      <div className="overflow-x-auto pb-1">
        <svg
          viewBox={`0 0 ${svgLayout.width} ${svgLayout.height}`}
          className="min-w-[680px] w-full select-none"
          role="img"
          aria-label={
            lang === 'id'
              ? 'Peta strip kapsul termal 334 hari dari Januari hingga November 2026'
              : '334-day rounded heat-capsule calendar strip from January to November 2026'
          }
        >
          <defs>
            <linearGradient id={onsetGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FB923C" />
              <stop offset="100%" stopColor="#DC2626" />
            </linearGradient>
            <linearGradient id={contGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FBBF24" stopOpacity="0.34" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.16" />
            </linearGradient>
            <linearGradient id={ordGradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#5EEAD4" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#0E6F6C" stopOpacity="0.10" />
            </linearGradient>
            <filter id={glowId} x="-40%" y="-40%" width="180%" height="180%">
              <feGaussianBlur stdDeviation="2.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Day-of-month column headers */}
          {days.map((d) => {
            if (d !== 1 && d % 5 !== 0 && d !== 27 && d !== 31) {
              return null;
            }
            const x = (svgLayout.xScale(d) ?? 0) + svgLayout.xScale.bandwidth() / 2;
            return (
              <text
                key={`day-hdr-${d}`}
                x={x}
                y={svgLayout.margin.top - 12}
                textAnchor="middle"
                fontSize={9.5}
                fontWeight={d === 27 ? 600 : 400}
                fontFamily="var(--font-mono)"
                fill={d === 27 ? 'var(--color-warning)' : 'var(--ink-muted)'}
              >
                {d}
              </text>
            );
          })}

          {/* Crisp Glowing Vertical Divider: 27 Mar · Peralihan Sumber NOAA 413 */}
          <g aria-hidden="true">
            <line
              x1={svgLayout.day27X}
              x2={svgLayout.day27X}
              y1={14}
              y2={svgLayout.marY + svgLayout.marH + 3}
              stroke="var(--color-warning)"
              strokeOpacity={0.28}
              strokeWidth={4}
            />
            <line
              x1={svgLayout.day27X}
              x2={svgLayout.day27X}
              y1={14}
              y2={svgLayout.marY + svgLayout.marH + 3}
              stroke="var(--color-warning)"
              strokeWidth={1.5}
              strokeDasharray="3 3"
            />
            <line
              x1={svgLayout.margin.left - 5}
              x2={svgLayout.day27X}
              y1={svgLayout.marY + svgLayout.marH + 3}
              y2={svgLayout.marY + svgLayout.marH + 3}
              stroke="var(--color-warning)"
              strokeWidth={1.2}
              strokeDasharray="3 3"
            />
            <line
              x1={svgLayout.margin.left - 5}
              x2={svgLayout.margin.left - 5}
              y1={svgLayout.aprY}
              y2={svgLayout.height - svgLayout.margin.bottom}
              stroke="var(--color-warning)"
              strokeWidth={2}
              strokeLinecap="round"
              opacity={0.55}
            />
            <text
              x={svgLayout.day27X + 7}
              y={17}
              fontSize={10}
              fontWeight={600}
              fontFamily="var(--font-sans)"
              fill="var(--color-warning)"
            >
              {lang === 'id'
                ? '27 Mar · Peralihan Sumber NOAA 413'
                : '27 Mar · NOAA Source Change 413'}
            </text>
          </g>

          {/* Month rows & human-readable right-side tallies */}
          {months.map((m) => {
            const y = svgLayout.yScale(m) ?? 0;
            const h = svgLayout.yScale.bandwidth();
            const cov = coverageByMonth.get(m);
            const dimmed = selectedMonth !== 'all' && selectedMonth !== m;
            return (
              <g key={`row-${m}`} opacity={dimmed ? 0.25 : 1}>
                <text
                  x={svgLayout.margin.left - 12}
                  y={y + h / 2 + 3.5}
                  textAnchor="end"
                  fontSize={11}
                  fontWeight={600}
                  fontFamily="var(--font-sans)"
                  fill="var(--ink-secondary)"
                >
                  {formatMonthName(m, lang, true)}
                </text>

                {cov && (
                  <text
                    x={svgLayout.width - svgLayout.margin.right + 14}
                    y={y + h / 2 + 3.5}
                    textAnchor="start"
                    fontSize={10}
                    fontFamily="var(--font-sans)"
                    fill={cov.events > 0 ? 'var(--color-onset)' : 'var(--ink-muted)'}
                  >
                    {formatMonthTally(cov, lang)}
                  </text>
                )}
              </g>
            );
          })}

          {/* 334 Tactile Rounded Heat-Capsules */}
          {parsedCells.map(({ night, month, day, category }) => {
            const x = svgLayout.xScale(day) ?? 0;
            const y = svgLayout.yScale(month) ?? 0;
            const w = svgLayout.xScale.bandwidth();
            const h = svgLayout.yScale.bandwidth();
            const cx = x + w / 2;
            const cy = y + h / 2;
            const dimmed = selectedMonth !== 'all' && selectedMonth !== month;
            const isSelected = activeCell?.night.date === night.date;
            const statusDesc = getStatusDescription(night, lang);

            const isOnset = category.startsWith('onset_');
            let fill = 'transparent';
            let stroke = 'var(--border-hairline)';
            let strokeWidth = 0.9;
            let strokeDasharray: string | undefined;

            if (isOnset) {
              fill = `url(#${onsetGradId})`;
              stroke = 'rgba(255, 255, 255, 0.55)';
              strokeWidth = 1;
            } else if (category === 'continuation') {
              fill = `url(#${contGradId})`;
              stroke = 'rgba(245, 158, 11, 0.45)';
              strokeWidth = 1;
            } else if (category === 'ordinary') {
              fill = `url(#${ordGradId})`;
              stroke = 'rgba(94, 234, 212, 0.34)';
              strokeWidth = 0.9;
            } else if (category === 'incomplete_target') {
              fill = 'var(--color-warning-bg)';
              stroke = 'var(--color-warning)';
              strokeWidth = 0.9;
              strokeDasharray = '2 2';
            }

            return (
              <g
                key={night.date}
                tabIndex={dimmed ? -1 : 0}
                role="button"
                aria-label={`${formatDate(night.date, lang, 'long')}: ${statusDesc}`}
                opacity={dimmed ? 0.2 : 1}
                className="cursor-pointer focus:outline-none"
                onMouseEnter={() => setActiveDate(night.date)}
                onFocus={() => setActiveDate(night.date)}
                onClick={() => onSelectDate(night.date)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onSelectDate(night.date);
                  }
                }}
              >
                {/* Luminous halo behind onset capsule */}
                {isOnset && (
                  <rect
                    x={x - 1.5}
                    y={y - 1.5}
                    width={w + 3}
                    height={h + 3}
                    rx={6.5}
                    fill="none"
                    stroke={
                      category === 'onset_l2'
                        ? l2Color
                        : category === 'onset_ridge'
                          ? ridgeColor
                          : category === 'onset_both'
                            ? '#FDE68A'
                            : 'rgba(248, 113, 113, 0.4)'
                    }
                    strokeWidth={category === 'onset_missed' ? 1 : 1.8}
                    opacity={0.85}
                    filter={`url(#${glowId})`}
                  />
                )}

                <rect
                  x={x}
                  y={y}
                  width={w}
                  height={h}
                  rx={5}
                  fill={fill}
                  stroke={isSelected ? 'var(--focus-ring)' : stroke}
                  strokeWidth={isSelected ? 2 : strokeWidth}
                  strokeDasharray={isSelected ? undefined : strokeDasharray}
                />

                {/* Clean center dot / accent for onset capture */}
                {category === 'onset_both' && (
                  <>
                    <circle cx={cx} cy={cy} r={3.2} fill="#FFFFFF" />
                    <circle cx={cx} cy={cy} r={5} fill="none" stroke={l2Color} strokeWidth={1.2} />
                  </>
                )}
                {category === 'onset_ridge' && (
                  <circle cx={cx} cy={cy} r={3} fill="#FEF3C7" />
                )}
                {category === 'onset_l2' && (
                  <circle cx={cx} cy={cy} r={3} fill="#DBEAFE" />
                )}
                {category === 'onset_missed' && (
                  <circle
                    cx={cx}
                    cy={cy}
                    r={2.8}
                    fill="none"
                    stroke="rgba(255,255,255,0.85)"
                    strokeWidth={1.2}
                  />
                )}
                {category === 'incomplete_target' && (
                  <circle cx={cx} cy={cy} r={1.8} fill="var(--color-warning)" />
                )}

                <title>
                  {`${formatDate(night.date, lang, 'long')} · ${statusDesc}${
                    night.target !== null
                      ? ` · THI ${formatNumber(night.target, lang, 2)} (P90 ${formatNumber(night.threshold, lang, 2)})`
                      : ''
                  }`}
                </title>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Sleek Capsule Legend */}
      <div className="specular-divider mt-3 mb-3.5" />
      <div
        className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[11px]"
        style={{ color: 'var(--ink-secondary)' }}
      >
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-flex h-3.5 w-3 items-center justify-center rounded-[4px]"
            style={{
              background: 'linear-gradient(180deg, #FB923C, #DC2626)',
              boxShadow: '0 0 8px rgba(248, 113, 113, 0.5)',
            }}
            aria-hidden="true"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </span>
          <span>
            {lang === 'id' ? 'Awal: tertangkap keduanya' : 'Onset: both'} (
            {formatInt(categoryCounts.onsetBoth, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-flex h-3.5 w-3 items-center justify-center rounded-[4px]"
            style={{
              background: 'linear-gradient(180deg, #FB923C, #DC2626)',
              boxShadow: `0 0 0 1.5px ${ridgeColor}`,
            }}
            aria-hidden="true"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-amber-100" />
          </span>
          <span>
            {lang === 'id' ? `Awal: hanya ${ridgeShort}` : `Onset: ${ridgeShort} only`} (
            {formatInt(categoryCounts.onsetRidge, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-flex h-3.5 w-3 items-center justify-center rounded-[4px]"
            style={{
              background: 'linear-gradient(180deg, #FB923C, #DC2626)',
              boxShadow: `0 0 0 1.5px ${l2Color}`,
            }}
            aria-hidden="true"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-blue-100" />
          </span>
          <span>
            {lang === 'id' ? `Awal: hanya ${l2Short}` : `Onset: ${l2Short} only`} (
            {formatInt(categoryCounts.onsetL2, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-flex h-3.5 w-3 items-center justify-center rounded-[4px]"
            style={{ background: 'linear-gradient(180deg, #FB923C, #DC2626)' }}
            aria-hidden="true"
          >
            <span className="h-1.5 w-1.5 rounded-full border border-white/85" />
          </span>
          <span>
            {lang === 'id' ? 'Awal: terlewat' : 'Onset: missed'} (
            {formatInt(categoryCounts.onsetMissed, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3.5 w-3 rounded-[4px] border"
            style={{
              background: 'rgba(245, 158, 11, 0.25)',
              borderColor: 'rgba(245, 158, 11, 0.45)',
            }}
            aria-hidden="true"
          />
          <span>
            {lang === 'id' ? 'Lanjutan gerah' : 'Hot continuation'} (
            {formatInt(categoryCounts.continuation, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3.5 w-3 rounded-[4px] border"
            style={{
              background: 'var(--color-verified-ok-bg)',
              borderColor: 'rgba(94, 234, 212, 0.34)',
            }}
            aria-hidden="true"
          />
          <span>
            {lang === 'id' ? 'Biasa terverifikasi' : 'Verified ordinary'} (
            {formatInt(categoryCounts.ordinary, lang)})
          </span>
        </span>

        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-3.5 w-3 rounded-[4px] border border-dashed"
            style={{ borderColor: 'var(--color-warning)' }}
            aria-hidden="true"
          />
          <span>
            {lang === 'id' ? 'Target belum lengkap' : 'Incomplete target'} (
            {formatInt(categoryCounts.incompleteTarget, lang)})
          </span>
        </span>
      </div>

      {/* Borderless Live Inspection Readout */}
      {activeCell && (
        <>
          <div className="specular-divider mt-4 mb-3.5" />
          <div
            aria-live="polite"
            className="flex flex-wrap items-center justify-between gap-3 text-xs"
          >
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-semibold" style={{ color: 'var(--ink-primary)' }}>
                  {formatDate(activeCell.night.date, lang, 'withWeekday')}
                </span>
                <span
                  className="optical-glass-pill px-2.5 py-0.5 text-[10px] font-semibold"
                  style={{
                    color:
                      activeCell.night.onset === 1
                        ? 'var(--color-onset)'
                        : activeCell.night.verified
                          ? 'var(--color-verified-ok)'
                          : 'var(--ink-secondary)',
                  }}
                >
                  {getStatusDescription(activeCell.night, lang)}
                </span>
              </div>
              <div
                className="tabular-nums flex flex-wrap gap-x-4 gap-y-0.5 text-[11px]"
                style={{ color: 'var(--ink-secondary)' }}
              >
                <span>
                  D−1: {formatNumber(activeCell.night.previous, lang, 2)} (P90{' '}
                  {formatNumber(activeCell.night.prev_threshold, lang, 2)})
                </span>
                <span>
                  16.00: {formatNumber(activeCell.night.afternoon_t, lang, 1)}°C / Td{' '}
                  {formatNumber(activeCell.night.afternoon_td, lang, 1)}°C
                </span>
                <span>
                  {lang === 'id' ? 'THI Malam' : 'Night THI'}:{' '}
                  {formatNumber(activeCell.night.target, lang, 2)} ({formatInt(activeCell.night.n_hours, lang)}/8)
                </span>
                <span>
                  {l2Short}: {formatNumber(activeCell.night.V1_B, lang, 3)} · {ridgeShort}:{' '}
                  {formatNumber(activeCell.night.V2, lang, 3)}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onSelectDate(activeCell.night.date)}
              className="optical-glass-pill inline-flex shrink-0 items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
              style={{ color: 'var(--ink-primary)' }}
            >
              <span>{lang === 'id' ? 'Buka Inspektor' : 'Open Inspector'}</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </>
      )}

      {scope === 'strict' && (
        <div
          className="mt-3 flex items-start gap-2 text-[11px]"
          style={{ color: 'var(--ink-muted)' }}
        >
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" style={{ color: 'var(--color-warning)' }} aria-hidden="true" />
          <span>
            {lang === 'id'
              ? 'Pada Uji Utama Ketat, tanggal mulai 27 Maret 2026 tidak memiliki bendera mutu baik eksplisit sehingga nilai masukan sore dan target malam dibiarkan kosong.'
              : 'Under the Strict Primary Test, dates from March 27 onward lack explicit good quality flags, leaving afternoon inputs and nighttime targets null.'}
          </span>
        </div>
      )}
    </ChartCard>
  );
}
