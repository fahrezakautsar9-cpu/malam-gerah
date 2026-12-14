import { useId, useMemo, useState } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { AlertTriangle, ArrowUpRight } from 'lucide-react';
import {
  formatDate,
  formatInt,
  formatMonthName,
  formatNumber,
  formatPercent,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type { Lang, MetaPayload, ScopeId, ScopePayload, Theme } from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface SourceAudit413ChartProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  meta: MetaPayload;
  lang: Lang;
  theme: Theme;
  onSelectDate: (date: string) => void;
}

interface MonthlySourceBucket {
  month: number;
  code223: number;
  code413: number;
  codeOther: number;
  total: number;
  verifiedInScope: number;
}

export function SourceAudit413Chart({
  scope,
  scopeData,
  meta,
  lang,
  theme,
  onSelectDate,
}: SourceAudit413ChartProps) {
  const [hoveredMonth, setHoveredMonth] = useState<number | null>(null);
  const uid = useId().replace(/:/g, '');

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const refitShort = getModelLabel('refit_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');

  const monthlyBuckets = useMemo<MonthlySourceBucket[]>(() => {
    const coverageByMonth = new Map<number, number>();
    for (const c of scopeData.coverage) {
      coverageByMonth.set(c.month, c.verified);
    }

    const byMonth = new Map<number, MonthlySourceBucket>();
    for (let m = 1; m <= 11; m += 1) {
      byMonth.set(m, {
        month: m,
        code223: 0,
        code413: 0,
        codeOther: 0,
        total: 0,
        verifiedInScope: coverageByMonth.get(m) ?? 0,
      });
    }

    for (const row of meta.sourceAudit) {
      const bucket = byMonth.get(row.month);
      if (!bucket) continue;
      if (row.temperature_Source_Code === '223') {
        bucket.code223 += row.observations;
      } else if (row.temperature_Source_Code === '413') {
        bucket.code413 += row.observations;
      } else {
        bucket.codeOther += row.observations;
      }
      bucket.total += row.observations;
    }

    return Array.from(byMonth.values());
  }, [meta.sourceAudit, scopeData.coverage]);

  const geometry = useMemo(() => {
    const width = 680;
    const height = 272;
    const margin = { top: 28, right: 20, bottom: 54, left: 56 };
    const innerWidth = width - margin.left - margin.right;
    const innerHeight = height - margin.top - margin.bottom;

    const monthKeys = monthlyBuckets.map((b) => String(b.month));
    const maxObs = Math.max(100, ...monthlyBuckets.map((b) => b.total));

    const xScale = scaleBand<string>()
      .domain(monthKeys)
      .range([margin.left, margin.left + innerWidth])
      .padding(0.28);

    // Bar baseline strictly at 0
    const yScale = scaleLinear()
      .domain([0, Math.ceil((maxObs + 100) / 300) * 300])
      .range([margin.top + innerHeight, margin.top]);

    const yTicks = yScale.ticks(5);
    const marX = (xScale('3') ?? margin.left) + xScale.bandwidth();
    const aprX = xScale('4') ?? margin.left;
    const transitionX = (marX + aprX) / 2;

    return {
      width,
      height,
      margin,
      innerWidth,
      innerHeight,
      xScale,
      yScale,
      yTicks,
      transitionX,
    };
  }, [monthlyBuckets]);

  const hoveredBucket =
    hoveredMonth !== null
      ? monthlyBuckets.find((b) => b.month === hoveredMonth) ?? null
      : null;

  const aprNov = meta.aprilNovember;
  const aprNovModels = ['V1_B', 'refit_B', 'V2'] as const;

  const tealHex = theme === 'dark' ? '#5EEAD4' : '#1E6B47';
  const copperHex = getModelColor('V2', theme);
  const slateHex = theme === 'dark' ? '#8A99AD' : '#647080';

  const title =
    lang === 'id'
      ? 'Audit Transisi Sumber NOAA GHCNh (223 → 413), Diagnostik Apr–Nov & 12 Perubahan Pilihan'
      : 'NOAA GHCNh Source Transition Audit (223 → 413), Apr–Nov Check & 12 Divergent Dates';

  const subtitle =
    lang === 'id'
      ? 'Pergantian kode sumber laporan suhu pada 27 Maret 2026 pukul 08.00 WIB mengalihkan sebagian besar pengamatan ke kode 413 dengan kolom mutu kosong.'
      : 'A station reporting transition on March 27, 2026 at 08:00 WIB shifted nearly all temperature records to source code 413 with blank quality flags.';

  return (
    <ChartCard
      figureNumber="08"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · NOAA GHCNh source audit`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Klik salah satu dari 12 tanggal perubahan keputusan untuk membuka Night Inspector.'
            : 'Click any of the 12 divergent decision dates to inspect its hourly curve.'}
        </span>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'month', label: lang === 'id' ? 'Bulan' : 'Month' },
          { key: 'c223', label: 'Code 223', align: 'right' },
          { key: 'c413', label: 'Code 413', align: 'right' },
          { key: 'other', label: '412 / Unlabeled', align: 'right' },
          { key: 'verified', label: lang === 'id' ? 'Malam Terverifikasi' : 'Verified Nights', align: 'right' },
        ],
        rows: monthlyBuckets.map((b) => ({
          id: String(b.month),
          cells: {
            month: formatMonthName(b.month, lang, false),
            c223: formatInt(b.code223, lang),
            c413: formatInt(b.code413, lang),
            other: formatInt(b.codeOther, lang),
            verified: formatInt(b.verifiedInScope, lang),
          },
        })),
      }}
    >
      <div className="space-y-6">
        {/* Part 1: Stacked Monthly Rounded Capsule Bars */}
        <section
          aria-label={
            lang === 'id'
              ? 'Komposisi kode sumber pengamatan suhu per bulan'
              : 'Monthly temperature observation source composition'
          }
          className="space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: tealHex, boxShadow: `0 0 8px ${tealHex}` }}
                  aria-hidden="true"
                />
                <span>
                  {lang === 'id'
                    ? 'Kode 223 (FM12/15/16 mutu eksplisit)'
                    : 'Code 223 (FM12/15/16 explicit QC flag)'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: copperHex, boxShadow: `0 0 8px ${copperHex}` }}
                  aria-hidden="true"
                />
                <span>
                  {lang === 'id'
                    ? 'Kode 413 (METAR mutu kosong pasca-27 Mar)'
                    : 'Code 413 (METAR blank QC post-Mar 27)'}
                </span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ backgroundColor: slateHex }}
                  aria-hidden="true"
                />
                <span>{lang === 'id' ? 'Kode 412 / kosong' : 'Code 412 / unlabeled'}</span>
              </span>
            </div>

            {hoveredBucket && (
              <span className="tabular-nums text-[11px] font-medium" style={{ color: 'var(--ink-primary)' }}>
                {formatMonthName(hoveredBucket.month, lang, false)}: 223=
                {formatInt(hoveredBucket.code223, lang)} · 413=
                {formatInt(hoveredBucket.code413, lang)} · {lang === 'id' ? 'lain' : 'other'}=
                {formatInt(hoveredBucket.codeOther, lang)} (
                {formatInt(hoveredBucket.verifiedInScope, lang)}{' '}
                {lang === 'id' ? 'malam terverifikasi' : 'verified nights'})
              </span>
            )}
          </div>

          <div className="overflow-x-auto">
            <svg
              viewBox={`0 0 ${geometry.width} ${geometry.height}`}
              className="block h-auto w-full min-w-[520px]"
              role="img"
              aria-label={
                lang === 'id'
                  ? 'Grafik batang kapsul bertumpuk kode sumber bulanan Jan–Nov 2026'
                  : 'Monthly stacked capsule bar chart of source codes Jan–Nov 2026'
              }
            >
              <defs>
                <linearGradient id={`src-223-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={tealHex} stopOpacity="1" />
                  <stop offset="100%" stopColor={tealHex} stopOpacity="0.62" />
                </linearGradient>
                <linearGradient id={`src-413-${uid}`} x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor={copperHex} stopOpacity="1" />
                  <stop offset="100%" stopColor={copperHex} stopOpacity="0.64" />
                </linearGradient>
                <filter id={`split-glow-${uid}`} x="-40%" y="-10%" width="180%" height="120%">
                  <feGaussianBlur stdDeviation="2.5" result="blur" />
                  <feMerge>
                    <feMergeNode in="blur" />
                    <feMergeNode in="SourceGraphic" />
                  </feMerge>
                </filter>
              </defs>

              {geometry.yTicks.map((tick) => {
                const y = geometry.yScale(tick);
                return (
                  <g key={tick}>
                    <line
                      x1={geometry.margin.left}
                      x2={geometry.width - geometry.margin.right}
                      y1={y}
                      y2={y}
                      stroke={tick === 0 ? 'var(--border-strong)' : 'var(--border-hairline)'}
                      strokeWidth={tick === 0 ? 1.25 : 0.85}
                    />
                    <text
                      x={geometry.margin.left - 8}
                      y={y + 3.5}
                      textAnchor="end"
                      fontSize={9.5}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-muted)"
                    >
                      {formatInt(tick, lang)}
                    </text>
                  </g>
                );
              })}

              {/* Glowing Vertical March 27 Transition Divider */}
              <line
                x1={geometry.transitionX}
                x2={geometry.transitionX}
                y1={geometry.margin.top - 10}
                y2={geometry.margin.top + geometry.innerHeight}
                stroke="var(--color-onset)"
                strokeWidth={1.75}
                strokeDasharray="4 3"
                filter={`url(#split-glow-${uid})`}
              />
              <text
                x={geometry.transitionX + 6}
                y={13}
                textAnchor="start"
                fontSize={9.5}
                fontWeight={600}
                fill="var(--color-onset)"
              >
                {lang === 'id' ? '27 Mar: 223 → 413' : 'Mar 27: 223 → 413'}
              </text>

              {monthlyBuckets.map((b) => {
                const x = geometry.xScale(String(b.month)) ?? 0;
                const bw = geometry.xScale.bandwidth();
                const zeroY = geometry.yScale(0);

                const y223Top = geometry.yScale(b.code223);
                const h223 = Math.max(0, zeroY - y223Top);

                const y413Top = geometry.yScale(b.code223 + b.code413);
                const h413 = Math.max(0, y223Top - y413Top);

                const yOtherTop = geometry.yScale(b.total);
                const hOther = Math.max(0, y413Top - yOtherTop);

                const yTotalTop = geometry.yScale(b.total);
                const totalH = Math.max(0, zeroY - yTotalTop);

                return (
                  <g
                    key={b.month}
                    onMouseEnter={() => setHoveredMonth(b.month)}
                    onMouseLeave={() => setHoveredMonth(null)}
                  >
                    {totalH > 0 && (
                      <clipPath id={`bar-cap-${b.month}-${uid}`}>
                        <rect x={x} y={yTotalTop} width={bw} height={totalH} rx={6} />
                      </clipPath>
                    )}

                    <g clipPath={`url(#bar-cap-${b.month}-${uid})`}>
                      {h223 > 0 && (
                        <rect
                          x={x}
                          y={y223Top}
                          width={bw}
                          height={h223}
                          fill={`url(#src-223-${uid})`}
                        >
                          <title>
                            {`${formatMonthName(b.month, lang, false)} · 223: ${b.code223}`}
                          </title>
                        </rect>
                      )}
                      {h413 > 0 && (
                        <rect
                          x={x}
                          y={y413Top}
                          width={bw}
                          height={h413}
                          fill={`url(#src-413-${uid})`}
                        >
                          <title>
                            {`${formatMonthName(b.month, lang, false)} · 413: ${b.code413}`}
                          </title>
                        </rect>
                      )}
                      {hOther > 0 && (
                        <rect
                          x={x}
                          y={yOtherTop}
                          width={bw}
                          height={hOther}
                          fill={slateHex}
                        >
                          <title>
                            {`${formatMonthName(b.month, lang, false)} · 412/null: ${b.codeOther}`}
                          </title>
                        </rect>
                      )}
                    </g>

                    <text
                      x={x + bw / 2}
                      y={zeroY + 15}
                      textAnchor="middle"
                      fontSize={10.5}
                      fontWeight={600}
                      fill="var(--ink-primary)"
                    >
                      {formatMonthName(b.month, lang, true)}
                    </text>
                    <text
                      x={x + bw / 2}
                      y={zeroY + 29}
                      textAnchor="middle"
                      fontSize={9}
                      fontFamily="var(--font-mono)"
                      fill={b.verifiedInScope > 0 ? 'var(--ink-secondary)' : 'var(--ink-muted)'}
                    >
                      {formatInt(b.verifiedInScope, lang)} {lang === 'id' ? 'mlm' : 'n'}
                    </text>
                  </g>
                );
              })}

              <text
                x={14}
                y={geometry.margin.top + geometry.innerHeight / 2}
                textAnchor="middle"
                fontSize={10}
                fontWeight={600}
                fill="var(--ink-secondary)"
                transform={`rotate(-90 14 ${geometry.margin.top + geometry.innerHeight / 2})`}
              >
                {lang === 'id' ? 'Jumlah pengamatan suhu' : 'Temperature observations'}
              </text>
            </svg>
          </div>

          <p className="text-[11px] leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
            {lang === 'id'
              ? 'Karena kode sumber 413 (mulai 27 Maret) memiliki kolom mutu kosong, aturan Uji Utama Ketat membuang seluruh pengamatan April–November sehingga hanya tersisa 60 malam terverifikasi (1 awal episode). Jalur Sensitivitas 413 menerima FM15/FM16 kode 413 lewat pemeriksaan kewajaran terpisah sehingga menghasilkan 180 malam terverifikasi (40 awal episode).'
              : 'Because source code 413 (from March 27 onward) leaves quality flags blank, the Strict Primary Test excludes all April–November records, leaving 60 verified nights (1 onset). Sensitivity 413 admits FM15/FM16 source 413 via separate plausibility screening, recovering 180 verified nights (40 onsets).'}
          </p>
        </section>

        <div className="specular-divider" />

        {/* Part 2: Borderless-Hairline April-November Descriptive Table */}
        <section
          aria-label={
            lang === 'id'
              ? 'Ringkasan pasca-perubahan April–November 2026'
              : 'Post-transition April–November 2026 diagnostic'
          }
          className="space-y-3"
        >
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <h4 className="text-xs font-semibold">
                {lang === 'id'
                  ? `Pemeriksaan Pasca-Perubahan Sumber: April–November 2026 (${formatInt(aprNov.budget.models.V2.n, lang)} malam · ${formatInt(aprNov.budget.models.V2.events, lang)} awal episode)`
                  : `Post-Transition Check: April–November 2026 (${formatInt(aprNov.budget.models.V2.n, lang)} nights · ${formatInt(aprNov.budget.models.V2.events, lang)} onsets)`}
              </h4>
              <p className="mt-0.5 text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                {lang === 'id'
                  ? 'Pemeriksaan deskriptif pasca-hoc pada sub-periode penuh setelah transisi 27 Maret; tidak ada pelatihan ulang model.'
                  : 'Descriptive post-hoc check across full months after the March 27 transition; no model refitting.'}
              </p>
            </div>
            <span
              className="optical-glass-pill inline-flex items-center gap-1 px-2.5 py-0.5 text-[10px] font-semibold"
              style={{
                color: 'var(--color-warning)',
              }}
            >
              <AlertTriangle className="h-3 w-3" aria-hidden="true" />
              <span>{lang === 'id' ? 'Deskriptif saja' : 'Descriptive check only'}</span>
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[540px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {lang === 'id' ? 'Pendekatan' : 'Approach'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    {lang === 'id'
                      ? `Jatah 10% (k=${aprNov.budget.k})`
                      : `10% Budget (k=${aprNov.budget.k})`}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    {lang === 'id' ? 'Sinyal 16.00 (TP / Total)' : 'Daily 16:00 (TP / Sel)'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    Brier ↓
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    AP ↑
                  </th>
                  <th scope="col" className="py-2 pl-3 text-right font-semibold">
                    ROC-AUC ↑
                  </th>
                </tr>
              </thead>
              <tbody>
                {aprNovModels.map((mk) => {
                  const budgetEntry = aprNov.budget.models[mk];
                  const comp = aprNov.comparison[mk];
                  const label =
                    mk === 'V1_B'
                      ? l2Short
                      : mk === 'refit_B'
                        ? refitShort
                        : ridgeShort;
                  const hex = getModelColor(mk, theme);
                  return (
                    <tr
                      key={mk}
                      className="border-b transition-colors last:border-b-0 hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <th scope="row" className="py-2.5 pr-3 font-medium">
                        <span className="inline-flex items-center gap-2">
                          <span
                            className="h-2 w-2 rounded-full"
                            style={{ backgroundColor: hex, boxShadow: `0 0 8px ${hex}` }}
                            aria-hidden="true"
                          />
                          <span>{label}</span>
                        </span>
                      </th>
                      <td className="tabular-nums px-2.5 py-2.5 text-right font-semibold">
                        {formatInt(budgetEntry.tp, lang)} / {formatInt(budgetEntry.selections, lang)}
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right">
                        {formatInt(comp.daily.tp, lang)} / {formatInt(comp.daily.selections, lang)}
                        <span className="ml-1 text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                          ({formatPercent(comp.daily.precision, lang, 1)})
                        </span>
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right font-medium">
                        {formatNumber(comp.metrics.brier, lang, 4)}
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right">
                        {formatNumber(comp.metrics.average_precision, lang, 3)}
                      </td>
                      <td className="tabular-nums py-2.5 pl-3 text-right">
                        {formatNumber(comp.metrics.roc_auc, lang, 3)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <div className="specular-divider" />

        {/* Part 3: Linear-Style 12 Divergent Choice Dates Table */}
        <section
          aria-label={
            lang === 'id'
              ? '12 tanggal perbedaan keputusan jatah 10% pada jalur Sensitivitas 413'
              : '12 divergent 10% budget decision dates under Sensitivity 413'
          }
          className="space-y-3"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h4 className="text-xs font-semibold">
              {lang === 'id'
                ? `12 Tanggal Perbedaan Pilihan Jatah 10% (${l2Short} vs ${ridgeShort})`
                : `12 Dates Where 10% Budget Decisions Diverged (${l2Short} vs ${ridgeShort})`}
            </h4>
            <span className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
              {lang === 'id'
                ? '6 dipilih hanya oleh salah satu model di masing-masing pihak (3 tepat vs 3 tepat).'
                : '6 unique picks per side (yielding 3 unique true hits each).'}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] border-collapse text-left text-xs">
              <thead>
                <tr
                  className="border-b text-[11px] uppercase tracking-wider"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    color: 'var(--ink-muted)',
                  }}
                >
                  <th scope="col" className="py-2 pr-3 font-semibold">
                    {lang === 'id' ? 'Tanggal' : 'Date'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 font-semibold">
                    {lang === 'id' ? 'Hasil Aktual' : 'Actual Outcome'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    {lang === 'id' ? 'THI / P90' : 'THI / P90'}
                  </th>
                  <th
                    scope="col"
                    className="px-2.5 py-2 text-right font-semibold"
                    style={{ color: getModelColor('V1_B') }}
                  >
                    {l2Short}
                  </th>
                  <th
                    scope="col"
                    className="px-2.5 py-2 text-right font-semibold"
                    style={{ color: getModelColor('V2') }}
                  >
                    {ridgeShort}
                  </th>
                  <th scope="col" className="py-2 pl-3 font-semibold">
                    {lang === 'id' ? 'Pilihan Jatah 10%' : '10% Budget Pick'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {meta.changedChoices413.map((row) => {
                  const isOnset = row.onset === 1;
                  const pickedBy = row.pick_V2_10 === 1 ? 'V2' : 'V1_B';
                  const pickedHex = getModelColor(pickedBy, theme);
                  return (
                    <tr
                      key={row.date}
                      onClick={() => onSelectDate(row.date)}
                      className="cursor-pointer border-b transition-colors last:border-b-0 hover:bg-black/[0.025] dark:hover:bg-white/[0.03]"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <th scope="row" className="py-2.5 pr-3 font-medium">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectDate(row.date);
                          }}
                          className="tabular-nums inline-flex items-center gap-1 font-semibold underline-offset-4 hover:underline"
                          style={{ color: 'var(--ink-primary)' }}
                        >
                          <span>{formatDate(row.date, lang, 'long')}</span>
                          <ArrowUpRight className="h-3 w-3 opacity-70" aria-hidden="true" />
                        </button>
                      </th>
                      <td className="px-2.5 py-2.5">
                        <span
                          className="inline-flex items-center gap-1.5 text-[11px] font-medium"
                          style={{
                            color: isOnset ? 'var(--color-onset)' : 'var(--color-verified-ok)',
                          }}
                        >
                          <span
                            aria-hidden="true"
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: isOnset
                                ? 'var(--color-onset)'
                                : 'var(--color-verified-ok)',
                              boxShadow: isOnset ? '0 0 8px var(--color-onset)' : 'none',
                            }}
                          />
                          {isOnset
                            ? lang === 'id'
                              ? 'Awal Episode'
                              : 'Onset'
                            : lang === 'id'
                              ? 'Biasa'
                              : 'Ordinary'}
                        </span>
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right">
                        {formatNumber(row.target, lang, 2)}{' '}
                        <span style={{ color: 'var(--ink-muted)' }}>
                          / {formatNumber(row.threshold, lang, 2)}
                        </span>
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right">
                        {formatNumber(row.V1_B, lang, 3)}
                        {row.signal_V1_B === 1 && (
                          <span
                            className="ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: getModelColor('V1_B'),
                            }}
                          >
                            sig
                          </span>
                        )}
                      </td>
                      <td className="tabular-nums px-2.5 py-2.5 text-right">
                        {formatNumber(row.V2, lang, 3)}
                        {row.signal_V2 === 1 && (
                          <span
                            className="ml-1.5 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                            style={{
                              backgroundColor: 'var(--bg-subtle)',
                              color: getModelColor('V2'),
                            }}
                          >
                            sig
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 pl-3">
                        <span
                          className="optical-glass-pill inline-flex items-center gap-1.5 px-2.5 py-0.5 text-[10px] font-semibold"
                          style={{ color: pickedHex }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{
                              backgroundColor: pickedHex,
                              boxShadow: `0 0 6px ${pickedHex}`,
                            }}
                            aria-hidden="true"
                          />
                          <span>{pickedBy === 'V2' ? ridgeShort : l2Short}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </ChartCard>
  );
}
