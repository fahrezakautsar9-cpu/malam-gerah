import { useId, useMemo } from 'react';
import { scaleBand, scaleLinear } from 'd3-scale';
import { ArrowRight, SlidersHorizontal } from 'lucide-react';
import { formatInt, formatPercent } from '../../lib/format';
import { getModelColor, getModelLabel } from '../../lib/modelLabels';
import type {
  AllocationRow,
  AllNightsStrategyKey,
  Lang,
  ScopeId,
  ScopePayload,
  WorkbenchTab,
} from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface AllocationSummaryCardProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  allocation: AllocationRow[];
  lang: Lang;
  onOpenWorkbenchTab: (tab: WorkbenchTab) => void;
}

const STRATEGY_ORDER: readonly AllNightsStrategyKey[] = ['V1_B', 'V2_only', 'hybrid'];

export function AllocationSummaryCard({
  scope,
  scopeData,
  allocation,
  lang,
  onOpenWorkbenchTab,
}: AllocationSummaryCardProps) {
  const uid = useId().replace(/:/g, '');
  const { all_nights } = scopeData.summary;

  const lblOrig = getModelLabel('V1_original', lang, 'short');
  const lblL2Onset = getModelLabel('V1_onsets_only', lang, 'short');
  const lblRidgeOnset = getModelLabel('V2_onsets_only', lang, 'short');

  const colorOrig = 'var(--color-model-notd)';
  const colorL2 = getModelColor('V1_B');
  const colorRidge = getModelColor('V2');

  const dev2425 = useMemo(() => {
    const rows = allocation.filter((r) => r.year === 2024 || r.year === 2025);
    return {
      k: rows.reduce((s, r) => s + r.k, 0),
      events: rows.reduce((s, r) => s + r.events, 0),
      orig: rows.reduce((s, r) => s + r.V1_original, 0),
      l2Onset: rows.reduce((s, r) => s + r.V1_onsets_only, 0),
      ridgeOnset: rows.reduce((s, r) => s + r.V2_onsets_only, 0),
    };
  }, [allocation]);

  const row2026 = useMemo(
    () => allocation.find((r) => r.year === 2026) ?? null,
    [allocation],
  );

  // Grouped SVG capsule chart for 2023–2026 allocation
  const groupedSvg = useMemo(() => {
    const width = 620;
    const height = 228;
    const margin = { top: 24, right: 20, bottom: 44, left: 36 };

    const years = allocation.map((r) => String(r.year));
    const xGroup = scaleBand<string>()
      .domain(years)
      .range([margin.left, width - margin.right])
      .paddingInner(0.32)
      .paddingOuter(0.12);

    const seriesKeys = ['orig', 'l2Onset', 'ridgeOnset'] as const;
    const xSub = scaleBand<string>()
      .domain([...seriesKeys])
      .range([0, xGroup.bandwidth()])
      .padding(0.2);

    const maxVal = Math.max(
      22,
      ...allocation.flatMap((r) => [r.V1_original, r.V1_onsets_only, r.V2_onsets_only]),
    );
    const yScale = scaleLinear()
      .domain([0, maxVal * 1.18])
      .nice(4)
      .range([height - margin.bottom, margin.top]);

    return {
      width,
      height,
      margin,
      xGroup,
      xSub,
      yScale,
      yTicks: yScale.ticks(4),
    };
  }, [allocation]);

  // Stacked SVG capsule chart for scopeData.summary.all_nights
  const allNightsSample = all_nights.V1_B;
  const stackedSvg = useMemo(() => {
    const width = 560;
    const rowH = 48;
    const margin = { top: 18, right: 98, bottom: 20, left: 176 };
    const height = margin.top + STRATEGY_ORDER.length * rowH + margin.bottom;
    const maxSel = Math.max(6, ...STRATEGY_ORDER.map((k) => all_nights[k].selections));
    const xScale = scaleLinear()
      .domain([0, maxSel])
      .range([margin.left, width - margin.right]);

    return { width, height, rowH, margin, xScale };
  }, [all_nights]);

  const l2GradId = `alloc-l2-grad-${uid}`;
  const ridgeGradId = `alloc-ridge-grad-${uid}`;
  const onsetSegGradId = `alloc-onset-grad-${uid}`;
  const hybridSegGradId = `alloc-hybrid-grad-${uid}`;
  const glowId = `alloc-glow-${uid}`;

  const headerAction = (
    <button
      type="button"
      onClick={() => onOpenWorkbenchTab('predictors')}
      className="optical-glass-pill inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
      style={{ color: 'var(--ink-primary)' }}
    >
      <SlidersHorizontal className="h-3.5 w-3.5" style={{ color: 'var(--color-model-ridge)' }} aria-hidden="true" />
      <span>
        {lang === 'id'
          ? 'Telusuri 37 Prediktor & Kalibrasi'
          : 'Explore 37 Predictors & Calibration'}
      </span>
      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
    </button>
  );

  return (
    <ChartCard
      figureNumber="04"
      title={
        lang === 'id'
          ? 'Diagnostik Alokasi: Efek Pemfokusan Target vs Efek Model'
          : 'Allocation Diagnostic: Target-Focus Effect vs Model Effect'
      }
      subtitle={
        lang === 'id'
          ? 'Memisahkan lonjakan temuan awal episode akibat membatasi pilihan ke malam setelah malam biasa (efek target) dari perbedaan peringkat model (efek model).'
          : 'Separates the jump in captured onsets driven by filtering out already-hot nights (target focus) from model re-ranking differences (model effect).'
      }
      scope={scope}
      lang={lang}
      sourceNote={
        lang === 'id'
          ? 'Validasi pengembangan 2023–2025 & periode lengkap 2026'
          : '2023–2025 development & 2026 all-nights evaluation'
      }
      headerAction={headerAction}
      footerNote={
        lang === 'id'
          ? 'Baris 2026 pada panel kiri merujuk pada jalur Sensitivitas 413 (281 malam lengkap, 28 pilihan).'
          : 'The 2026 row on the left reflects Sensitivity 413 (281 complete nights, 28 selections).'
      }
      accessibleTable={{
        caption:
          lang === 'id'
            ? 'Perbandingan temuan awal episode per tahun menurut fokus target dan model'
            : 'Yearly onset detections by target-focus and ranking model (2023–2026)',
        columns: [
          { key: 'year', label: lang === 'id' ? 'Tahun / Sumber' : 'Year / Source' },
          { key: 'k', label: lang === 'id' ? 'Pilihan' : 'Picks', align: 'right' },
          { key: 'events', label: lang === 'id' ? 'Awal Aktual' : 'Onsets', align: 'right' },
          { key: 'orig', label: lblOrig, align: 'right' },
          { key: 'l2Onset', label: lblL2Onset, align: 'right' },
          { key: 'ridgeOnset', label: lblRidgeOnset, align: 'right' },
        ],
        rows: allocation.map((r) => ({
          id: String(r.year),
          cells: {
            year:
              r.source === 'sensitivity_413'
                ? `${r.year} (${lang === 'id' ? 'Sensitivitas 413' : 'Sensitivity 413'})`
                : `${r.year} (${lang === 'id' ? 'Pengembangan' : 'Development'})`,
            k: formatInt(r.k, lang),
            events: formatInt(r.events, lang),
            orig: formatInt(r.V1_original, lang),
            l2Onset: formatInt(r.V1_onsets_only, lang),
            ridgeOnset: formatInt(r.V2_onsets_only, lang),
          },
        })),
      }}
    >
      <div className="grid gap-6 lg:grid-cols-[minmax(0,7fr)_auto_minmax(0,5fr)] lg:items-stretch">
        {/* Left Panel: 2023–2026 Target Focus vs Model Effect (Borderless) */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <h4
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {lang === 'id'
                ? 'Awal Episode Tertangkap (2023–2026 · Jatah 10% Seluruh Malam)'
                : 'Captured Onsets (2023–2026 · 10% All-Nights Quota)'}
            </h4>

            {/* Clean borderless denominator callouts */}
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                  2024–2025 · {formatInt(dev2425.k, lang)}{' '}
                  {lang === 'id' ? 'pilihan' : 'picks'}
                </div>
                <div className="tabular-nums mt-0.5 text-xl font-semibold tracking-tight">
                  {formatInt(dev2425.orig, lang)} → {formatInt(dev2425.l2Onset, lang)} →{' '}
                  {formatInt(dev2425.ridgeOnset, lang)}
                </div>
                <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                  {lang === 'id'
                    ? `+${formatInt(dev2425.l2Onset - dev2425.orig, lang)} dari fokus target · +${formatInt(dev2425.ridgeOnset - dev2425.l2Onset, lang)} dari model`
                    : `+${formatInt(dev2425.l2Onset - dev2425.orig, lang)} target focus · +${formatInt(dev2425.ridgeOnset - dev2425.l2Onset, lang)} model effect`}
                </p>
              </div>

              {row2026 && (
                <div>
                  <div className="text-[11px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? '2026 Sensitivitas 413' : '2026 Sensitivity 413'} ·{' '}
                    {formatInt(row2026.k, lang)} {lang === 'id' ? 'pilihan' : 'picks'}
                  </div>
                  <div className="tabular-nums mt-0.5 text-xl font-semibold tracking-tight">
                    {formatInt(row2026.V1_original, lang)} →{' '}
                    {formatInt(row2026.V1_onsets_only, lang)} vs{' '}
                    {formatInt(row2026.V2_onsets_only, lang)}
                  </div>
                  <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                    {lang === 'id'
                      ? `+${formatInt(row2026.V1_onsets_only - row2026.V1_original, lang)} dari fokus target · ${formatInt(row2026.V2_onsets_only - row2026.V1_onsets_only, lang)} selisih model`
                      : `+${formatInt(row2026.V1_onsets_only - row2026.V1_original, lang)} target focus · ${formatInt(row2026.V2_onsets_only - row2026.V1_onsets_only, lang)} model diff`}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Rounded Glowing Capsule Bar Chart */}
          <svg
            viewBox={`0 0 ${groupedSvg.width} ${groupedSvg.height}`}
            className="w-full overflow-visible"
            role="img"
            aria-label={
              lang === 'id'
                ? 'Grafik kapsul alokasi tahunan 2023 hingga 2026'
                : 'Rounded capsule bar chart of yearly onset allocation from 2023 to 2026'
            }
          >
            <defs>
              <linearGradient id={l2GradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6BA6FF" />
                <stop offset="100%" stopColor="#1D56B8" />
              </linearGradient>
              <linearGradient id={ridgeGradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#FBBF24" />
                <stop offset="100%" stopColor="#B84A14" />
              </linearGradient>
              <linearGradient id={onsetSegGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#DC2626" />
                <stop offset="100%" stopColor="#FB923C" />
              </linearGradient>
              <linearGradient id={hybridSegGradId} x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#0E6F6C" />
                <stop offset="100%" stopColor="#5EEAD4" />
              </linearGradient>
              <filter id={glowId} x="-20%" y="-20%" width="140%" height="140%">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {groupedSvg.yTicks.map((tick) => {
              const y = groupedSvg.yScale(tick);
              return (
                <g key={tick}>
                  <line
                    x1={groupedSvg.margin.left}
                    x2={groupedSvg.width - groupedSvg.margin.right}
                    y1={y}
                    y2={y}
                    stroke="var(--border-hairline)"
                    strokeWidth={1}
                  />
                  <text
                    x={groupedSvg.margin.left - 8}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    {formatInt(tick, lang)}
                  </text>
                </g>
              );
            })}

            {allocation.map((row) => {
              const gx = groupedSvg.xGroup(String(row.year)) ?? 0;
              const bars = [
                {
                  key: 'orig',
                  val: row.V1_original,
                  fill: 'var(--bg-subtle)',
                  stroke: colorOrig,
                  label: lblOrig,
                  dashed: true,
                },
                {
                  key: 'l2Onset',
                  val: row.V1_onsets_only,
                  fill: `url(#${l2GradId})`,
                  stroke: colorL2,
                  label: lblL2Onset,
                  dashed: false,
                },
                {
                  key: 'ridgeOnset',
                  val: row.V2_onsets_only,
                  fill: `url(#${ridgeGradId})`,
                  stroke: colorRidge,
                  label: lblRidgeOnset,
                  dashed: false,
                },
              ];
              const baselineY = groupedSvg.yScale(0);

              return (
                <g key={row.year}>
                  {bars.map((bar) => {
                    const bx = gx + (groupedSvg.xSub(bar.key) ?? 0);
                    const bw = groupedSvg.xSub.bandwidth();
                    const by = groupedSvg.yScale(bar.val);
                    const bh = Math.max(4, baselineY - by);
                    return (
                      <g key={bar.key}>
                        <rect
                          x={bx}
                          y={by}
                          width={bw}
                          height={bh}
                          rx={6}
                          fill={bar.fill}
                          stroke={bar.dashed ? bar.stroke : 'rgba(255, 255, 255, 0.25)'}
                          strokeWidth={bar.dashed ? 1.5 : 0.75}
                          strokeDasharray={bar.dashed ? '3 2' : undefined}
                          filter={bar.dashed ? undefined : `url(#${glowId})`}
                        >
                          <title>{`${row.year} · ${bar.label}: ${formatInt(bar.val, lang)} / ${formatInt(row.events, lang)} (${lang === 'id' ? 'jatah' : 'quota'} ${row.k})`}</title>
                        </rect>
                        <text
                          x={bx + bw / 2}
                          y={by - 6}
                          textAnchor="middle"
                          fontSize={10.5}
                          fontWeight={600}
                          fontFamily="var(--font-mono)"
                          fill="var(--ink-primary)"
                        >
                          {formatInt(bar.val, lang)}
                        </text>
                      </g>
                    );
                  })}

                  <text
                    x={gx + groupedSvg.xGroup.bandwidth() / 2}
                    y={groupedSvg.height - 22}
                    textAnchor="middle"
                    fontSize={11.5}
                    fontWeight={600}
                    fontFamily="var(--font-sans)"
                    fill="var(--ink-primary)"
                  >
                    {row.year}
                  </text>
                  <text
                    x={gx + groupedSvg.xGroup.bandwidth() / 2}
                    y={groupedSvg.height - 8}
                    textAnchor="middle"
                    fontSize={9.5}
                    fontFamily="var(--font-sans)"
                    fill="var(--ink-muted)"
                  >
                    {formatInt(row.k, lang)} {lang === 'id' ? 'pilihan' : 'picks'} ·{' '}
                    {formatInt(row.events, lang)} {lang === 'id' ? 'awal' : 'onsets'}
                  </text>
                </g>
              );
            })}
          </svg>

          <div
            className="flex flex-wrap gap-x-4 gap-y-1.5 text-[11px]"
            style={{ color: 'var(--ink-secondary)' }}
          >
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[4px] border border-dashed"
                style={{ borderColor: colorOrig, backgroundColor: 'var(--bg-subtle)' }}
                aria-hidden="true"
              />
              <span>{lblOrig}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[4px]"
                style={{ background: 'linear-gradient(180deg, #6BA6FF, #1D56B8)' }}
                aria-hidden="true"
              />
              <span>{lblL2Onset}</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-3 w-3 rounded-[4px]"
                style={{ background: 'linear-gradient(180deg, #FBBF24, #B84A14)' }}
                aria-hidden="true"
              />
              <span>{lblRidgeOnset}</span>
            </span>
          </div>
        </div>

        {/* Specular Divider */}
        <div className="specular-divider-v hidden lg:block" aria-hidden="true" />
        <div className="specular-divider lg:hidden" aria-hidden="true" />

        {/* Right Panel: Active Scope All-Nights Strategy Decomposition (Borderless) */}
        <div className="flex flex-col justify-between space-y-4">
          <div>
            <h4
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {lang === 'id'
                ? `Komposisi Pilihan Seluruh Malam (${formatInt(allNightsSample.selections, lang)} dari ${formatInt(allNightsSample.n, lang)})`
                : `All-Nights Strategy Breakdown (${formatInt(allNightsSample.selections, lang)} of ${formatInt(allNightsSample.n, lang)})`}
            </h4>
            <p className="mt-1.5 text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {lang === 'id'
                ? `Total malam gerah lengkap (awal + lanjutan): ${formatInt(allNightsSample.events, lang)}. Memusatkan seluruh jatah ke awal episode menghilangkan slot malam lanjutan.`
                : `Total complete hot nights (onsets + continuations): ${formatInt(allNightsSample.events, lang)}. Focusing solely on onsets drops all hot continuations.`}
            </p>

            <svg
              viewBox={`0 0 ${stackedSvg.width} ${stackedSvg.height}`}
              className="mt-4 w-full overflow-visible"
              role="img"
              aria-label={
                lang === 'id'
                  ? 'Perbandingan kapsul strategi alokasi seluruh malam'
                  : 'All-nights allocation strategy capsule comparison'
              }
            >
              {STRATEGY_ORDER.map((key, idx) => {
                const st = all_nights[key];
                const yMid = stackedSvg.margin.top + idx * stackedSvg.rowH + stackedSvg.rowH / 2;
                const barH = 18;
                const barY = yMid - barH / 2;
                const label =
                  key === 'V1_B'
                    ? getModelLabel('V1_original', lang, 'short')
                    : getModelLabel(key, lang, 'short');

                const x0 = stackedSvg.xScale(0);
                const wOnsets = stackedSvg.xScale(st.onsets) - x0;
                const wCont =
                  stackedSvg.xScale(st.onsets + st.continuations) - stackedSvg.xScale(st.onsets);
                const wFp =
                  stackedSvg.xScale(st.onsets + st.continuations + st.fp) -
                  stackedSvg.xScale(st.onsets + st.continuations);
                const xEnd = stackedSvg.xScale(st.selections);

                return (
                  <g key={key}>
                    <text
                      x={stackedSvg.margin.left - 12}
                      y={yMid + 3.5}
                      textAnchor="end"
                      fontSize={11.5}
                      fontWeight={600}
                      fontFamily="var(--font-sans)"
                      fill="var(--ink-primary)"
                    >
                      {label}
                    </text>

                    {/* Track behind capsule */}
                    <rect
                      x={x0}
                      y={barY}
                      width={Math.max(2, xEnd - x0)}
                      height={barH}
                      rx={6}
                      fill="var(--bg-subtle)"
                    />

                    {/* Onsets capsule segment */}
                    {st.onsets > 0 && (
                      <rect
                        x={x0}
                        y={barY}
                        width={wOnsets}
                        height={barH}
                        rx={6}
                        fill={`url(#${onsetSegGradId})`}
                      />
                    )}
                    {/* Continuations capsule segment */}
                    {st.continuations > 0 && (
                      <rect
                        x={x0 + wOnsets}
                        y={barY}
                        width={wCont}
                        height={barH}
                        rx={6}
                        fill={`url(#${hybridSegGradId})`}
                      />
                    )}
                    {/* False alarms segment */}
                    {st.fp > 0 && (
                      <rect
                        x={x0 + wOnsets + wCont}
                        y={barY}
                        width={wFp}
                        height={barH}
                        rx={6}
                        fill="var(--color-fp-bg)"
                        stroke="var(--color-fp)"
                        strokeWidth={1.1}
                      />
                    )}

                    <text
                      x={xEnd + 10}
                      y={yMid + 3.5}
                      textAnchor="start"
                      fontSize={11}
                      fontWeight={600}
                      fontFamily="var(--font-mono)"
                      fill="var(--ink-primary)"
                    >
                      {formatInt(st.tp, lang)}/{formatInt(st.selections, lang)} (
                      {formatPercent(st.precision, lang, 1)})
                    </text>
                  </g>
                );
              })}
            </svg>

            <div
              className="mt-2.5 flex flex-wrap gap-x-3.5 gap-y-1.5 text-[11px]"
              style={{ color: 'var(--ink-secondary)' }}
            >
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: 'linear-gradient(90deg, #DC2626, #FB923C)' }}
                  aria-hidden="true"
                />
                <span>{lang === 'id' ? 'Awal episode' : 'Onsets'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full"
                  style={{ background: 'linear-gradient(90deg, #0E6F6C, #5EEAD4)' }}
                  aria-hidden="true"
                />
                <span>{lang === 'id' ? 'Lanjutan episode' : 'Continuations'}</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-full border"
                  style={{ backgroundColor: 'var(--color-fp-bg)', borderColor: 'var(--color-fp)' }}
                  aria-hidden="true"
                />
                <span>{lang === 'id' ? 'Alarm keliru' : 'False alarms'}</span>
              </span>
            </div>
          </div>

          <div>
            <div className="specular-divider mb-3" />
            <p className="text-xs leading-relaxed" style={{ color: 'var(--ink-secondary)' }}>
              {lang === 'id'
                ? 'Menjaga slot kelanjutan sambil menata ulang sisa jatah dengan Regresi Ridge THI mempertahankan cakupan malam gerah total tanpa mengorbankan episode yang sedang berlangsung.'
                : 'Preserving continuation slots while re-ranking remaining picks with Ridge THI maintains total hot-night coverage without dropping active episodes.'}
            </p>
          </div>
        </div>
      </div>
    </ChartCard>
  );
}
