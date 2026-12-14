import { useId, useMemo, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import { area as d3Area, curveMonotoneX, line as d3Line } from 'd3-shape';
import { motion, useReducedMotion } from 'framer-motion';
import { Info } from 'lucide-react';
import {
  formatInt,
  formatNumber,
  formatPercent,
  formatSignedDelta,
} from '../../lib/format';
import { COPY } from '../../lib/i18n';
import { getModelColor, getModelLabel, PROB_MODEL_KEYS } from '../../lib/modelLabels';
import type {
  CalibrationBin,
  Lang,
  ProbModelKey,
  ScopeId,
  ScopePayload,
  Theme,
} from '../../types/research';
import { ChartCard } from '../ui/ChartCard';

export interface CalibrationReliabilityPlotProps {
  scope: ScopeId;
  scopeData: ScopePayload;
  lang: Lang;
  theme: Theme;
}

export function CalibrationReliabilityPlot({
  scope,
  scopeData,
  lang,
  theme,
}: CalibrationReliabilityPlotProps) {
  const [selectedModels, setSelectedModels] = useState<ProbModelKey[]>(['V2', 'V1_B']);
  const [hoveredBin, setHoveredBin] = useState<CalibrationBin | null>(null);
  const shouldReduceMotion = useReducedMotion();
  const uid = useId().replace(/:/g, '');

  const l2Short = getModelLabel('V1_B', lang, 'short');
  const ridgeShort = getModelLabel('V2', lang, 'short');

  const toggleModel = (key: ProbModelKey) => {
    setSelectedModels((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((k) => k !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const binsByModel = useMemo(() => {
    const map = new Map<ProbModelKey, CalibrationBin[]>();
    for (const k of PROB_MODEL_KEYS) {
      map.set(
        k,
        scopeData.summary.calibration
          .filter((b) => b.model === k)
          .sort((a, b) => a.bin - b.bin),
      );
    }
    return map;
  }, [scopeData.summary.calibration]);

  const maxBinN = useMemo(() => {
    let maxN = 1;
    for (const b of scopeData.summary.calibration) {
      if (b.n > maxN) maxN = b.n;
    }
    return maxN;
  }, [scopeData.summary.calibration]);

  const geometry = useMemo(() => {
    const plotSize = 360;
    const margin = { top: 24, right: 24, bottom: 48, left: 54 };
    const width = plotSize + margin.left + margin.right;
    const height = plotSize + margin.top + margin.bottom;

    let maxBinVal = 0;
    for (const bin of scopeData.summary.calibration) {
      if (bin.predicted > maxBinVal) maxBinVal = bin.predicted;
      if (bin.observed > maxBinVal) maxBinVal = bin.observed;
    }
    const maxDomain = Math.min(1, Math.max(0.4, Math.ceil((maxBinVal + 0.05) * 10) / 10));

    // Strictly symmetric 1:1 square coordinate space so diagonal is exactly 45 deg
    const xScale = scaleLinear()
      .domain([0, maxDomain])
      .range([margin.left, margin.left + plotSize]);
    const yScale = scaleLinear()
      .domain([0, maxDomain])
      .range([margin.top + plotSize, margin.top]);

    const lineBuilder = d3Line<CalibrationBin>()
      .curve(curveMonotoneX)
      .x((d) => xScale(d.predicted))
      .y((d) => yScale(d.observed));

    const areaBuilder = d3Area<CalibrationBin>()
      .curve(curveMonotoneX)
      .x((d) => xScale(d.predicted))
      .y0(yScale(0))
      .y1((d) => yScale(d.observed));

    const ticks = xScale.ticks(5);

    return {
      width,
      height,
      plotSize,
      margin,
      maxDomain,
      xScale,
      yScale,
      lineBuilder,
      areaBuilder,
      ticks,
    };
  }, [scopeData.summary.calibration]);

  const metrics = scopeData.summary.metrics;
  const baselineBrier = metrics.V1_B.brier;
  const ridgeBrier = metrics.V2.brier;
  const prevalence = metrics.V2.prevalence;
  const ridgeMeanPred = metrics.V2.mean_prediction;
  const l2MeanPred = metrics.V1_B.mean_prediction;

  const bestBrier = Math.min(...PROB_MODEL_KEYS.map((k) => metrics[k].brier));
  const bestAp = Math.max(...PROB_MODEL_KEYS.map((k) => metrics[k].average_precision));
  const bestRoc = Math.max(...PROB_MODEL_KEYS.map((k) => metrics[k].roc_auc));

  const title =
    lang === 'id'
      ? 'Diagram Reliabilitas Kalibrasi (1:1) & Kualitas Probabilitas 6 Model'
      : 'Symmetric 1:1 Calibration Reliability & 6-Model Probabilistic Benchmark';

  const subtitle =
    lang === 'id'
      ? 'Rata-rata peluang prediksi vs frekuensi awal episode aktual per kelompok kuantil. Garis putus-putus 45° menandai kalibrasi sempurna (prediksi = aktual).'
      : 'Mean predicted probability vs observed onset frequency across quantile bins. The 45° dashed diagonal represents perfect calibration (predicted = observed).';

  const prevalenceExceeds = prevalence > ridgeMeanPred && prevalence > l2MeanPred;

  return (
    <ChartCard
      figureNumber="03"
      title={title}
      subtitle={subtitle}
      scope={scope}
      lang={lang}
      sourceNote={`${COPY[lang].brand.stationLabel} · ${formatInt(metrics.V2.n, lang)} ${lang === 'id' ? 'malam terverifikasi' : 'verified nights'}`}
      footerNote={
        <span>
          {lang === 'id'
            ? 'Brier lebih rendah = lebih akurat; AP & ROC-AUC lebih tinggi = pemeringkatan lebih tajam.'
            : 'Lower Brier = lower probability error; higher AP & ROC-AUC = sharper ranking.'}
        </span>
      }
      headerAction={
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedModels([...PROB_MODEL_KEYS])}
            className="optical-glass-pill px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-secondary)' }}
          >
            {lang === 'id' ? 'Semua (6)' : 'All (6)'}
          </button>
          <button
            type="button"
            onClick={() => setSelectedModels(['V2', 'V1_B'])}
            className="optical-glass-pill px-2.5 py-1 text-[11px] font-medium transition-opacity hover:opacity-85"
            style={{ color: 'var(--ink-primary)' }}
          >
            {lang === 'id' ? 'Pasangan utama' : 'Primary pair'}
          </button>
        </div>
      }
      accessibleTable={{
        caption: title,
        columns: [
          { key: 'model', label: lang === 'id' ? 'Model' : 'Model' },
          { key: 'bin', label: lang === 'id' ? 'Kelompok' : 'Bin', align: 'right' },
          { key: 'n', label: 'n', align: 'right' },
          { key: 'predicted', label: lang === 'id' ? 'Prediksi' : 'Predicted', align: 'right' },
          { key: 'observed', label: lang === 'id' ? 'Aktual' : 'Observed', align: 'right' },
        ],
        rows: scopeData.summary.calibration.map((b) => ({
          id: `${b.model}-${b.bin}`,
          cells: {
            model: getModelLabel(b.model, lang, 'short'),
            bin: b.bin + 1,
            n: b.n,
            predicted: formatPercent(b.predicted, lang, 1),
            observed: formatPercent(b.observed, lang, 1),
          },
        })),
      }}
    >
      {/* Tactile Optical Glass Model Toggle Pills */}
      <div
        className="mb-4 flex flex-wrap gap-2"
        role="group"
        aria-label={
          lang === 'id'
            ? 'Pilih model pada diagram reliabilitas'
            : 'Toggle models in reliability plot'
        }
      >
        {PROB_MODEL_KEYS.map((key) => {
          const active = selectedModels.includes(key);
          const colorHex = getModelColor(key, theme);
          return (
            <motion.button
              key={key}
              type="button"
              aria-pressed={active}
              whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
              onClick={() => toggleModel(key)}
              className="optical-glass-pill inline-flex items-center gap-2 px-3 py-1 text-xs font-medium transition-all"
              style={
                active
                  ? {
                      background: 'var(--glass-pill-active-bg)',
                      boxShadow: `0 0 18px ${colorHex}26, var(--glass-pill-active-shadow)`,
                      borderColor: colorHex,
                      borderTopColor: 'var(--border-specular)',
                      color: 'var(--ink-primary)',
                    }
                  : {
                      color: 'var(--ink-muted)',
                      opacity: 0.72,
                    }
              }
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{
                  backgroundColor: colorHex,
                  boxShadow: active ? `0 0 8px ${colorHex}` : 'none',
                }}
                aria-hidden="true"
              />
              <span>{getModelLabel(key, lang, 'short')}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Top Row: Square 1:1 SVG Reliability Plot + Bin Detail & 6-Model Table */}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start">
        <div className="mx-auto w-full max-w-[440px]">
          <svg
            viewBox={`0 0 ${geometry.width} ${geometry.height}`}
            className="block h-auto w-full overflow-visible"
            role="img"
            aria-label={title}
          >
            <defs>
              <clipPath id={`cal-clip-${uid}`}>
                <rect
                  x={geometry.margin.left}
                  y={geometry.margin.top}
                  width={geometry.plotSize}
                  height={geometry.plotSize}
                  rx={16}
                />
              </clipPath>

              {PROB_MODEL_KEYS.map((k) => {
                const hex = getModelColor(k, theme);
                return (
                  <linearGradient
                    key={k}
                    id={`cal-area-${k}-${uid}`}
                    x1="0%"
                    y1="0%"
                    x2="0%"
                    y2="100%"
                  >
                    <stop offset="0%" stopColor={hex} stopOpacity="0.22" />
                    <stop offset="100%" stopColor={hex} stopOpacity="0.01" />
                  </linearGradient>
                );
              })}
            </defs>

            {/* Translucent Optical Glass Square Stage */}
            <rect
              x={geometry.margin.left}
              y={geometry.margin.top}
              width={geometry.plotSize}
              height={geometry.plotSize}
              rx={16}
              fill={theme === 'dark' ? 'rgba(6, 10, 20, 0.56)' : 'rgba(255, 253, 249, 0.58)'}
              stroke="var(--border-hairline)"
              strokeWidth={1}
              pointerEvents="none"
            />

            {/* Clipped Grid, 45° Line & Bezier Curves */}
            <g clipPath={`url(#cal-clip-${uid})`}>
              {geometry.ticks.map((tick) => {
                const x = geometry.xScale(tick);
                const y = geometry.yScale(tick);
                return (
                  <g key={tick} pointerEvents="none">
                    <line
                      x1={x}
                      x2={x}
                      y1={geometry.margin.top}
                      y2={geometry.margin.top + geometry.plotSize}
                      stroke="var(--border-hairline)"
                      strokeWidth={0.85}
                      opacity={0.75}
                    />
                    <line
                      x1={geometry.margin.left}
                      x2={geometry.margin.left + geometry.plotSize}
                      y1={y}
                      y2={y}
                      stroke="var(--border-hairline)"
                      strokeWidth={0.85}
                      opacity={0.75}
                    />
                  </g>
                );
              })}

              {/* Exact 45-degree Perfect Calibration Diagonal */}
              <line
                x1={geometry.xScale(0)}
                y1={geometry.yScale(0)}
                x2={geometry.xScale(geometry.maxDomain)}
                y2={geometry.yScale(geometry.maxDomain)}
                stroke="var(--ink-muted)"
                strokeWidth={1.35}
                strokeDasharray="5 4"
                opacity={0.75}
                pointerEvents="none"
              />

              {/* Observed Prevalence Horizontal Guide */}
              {prevalence <= geometry.maxDomain && (
                <line
                  x1={geometry.margin.left}
                  x2={geometry.margin.left + geometry.plotSize}
                  y1={geometry.yScale(prevalence)}
                  y2={geometry.yScale(prevalence)}
                  stroke="var(--color-onset)"
                  strokeWidth={1}
                  strokeDasharray="2 3"
                  opacity={0.55}
                  pointerEvents="none"
                />
              )}

              {/* Smooth Glossy Area Under-Fill + Monotone Bezier Curves */}
              {selectedModels.map((modelKey) => {
                const bins = binsByModel.get(modelKey) ?? [];
                const pathD = geometry.lineBuilder(bins) ?? '';
                const areaD = geometry.areaBuilder(bins) ?? '';
                const colorHex = getModelColor(modelKey, theme);
                const isPrimary = modelKey === 'V2' || modelKey === 'V1_B';

                return (
                  <g key={`curve-${modelKey}`} pointerEvents="none">
                    {areaD && isPrimary && (
                      <path
                        d={areaD}
                        fill={`url(#cal-area-${modelKey}-${uid})`}
                        opacity={0.85}
                      />
                    )}
                    {pathD && (
                      <path
                        d={pathD}
                        fill="none"
                        stroke={colorHex}
                        strokeWidth={isPrimary ? 2.6 : 1.85}
                        strokeLinecap="round"
                        strokeOpacity={isPrimary ? 0.98 : 0.8}
                      />
                    )}
                  </g>
                );
              })}
            </g>

            {/* Axis Tick Labels */}
            {geometry.ticks.map((tick) => {
              const x = geometry.xScale(tick);
              const y = geometry.yScale(tick);
              return (
                <g key={`lbl-${tick}`} pointerEvents="none">
                  <text
                    x={x}
                    y={geometry.margin.top + geometry.plotSize + 17}
                    textAnchor="middle"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    {formatPercent(tick, lang, 0)}
                  </text>
                  <text
                    x={geometry.margin.left - 9}
                    y={y + 3.5}
                    textAnchor="end"
                    fontSize={10}
                    fontFamily="var(--font-mono)"
                    fill="var(--ink-muted)"
                  >
                    {formatPercent(tick, lang, 0)}
                  </text>
                </g>
              );
            })}

            {/* Reference Annotations */}
            <g pointerEvents="none">
              <text
                x={geometry.xScale(geometry.maxDomain) - 10}
                y={geometry.yScale(geometry.maxDomain) + 18}
                textAnchor="end"
                fontSize={9.5}
                fontFamily="var(--font-mono)"
                fill="var(--ink-muted)"
              >
                45° ({lang === 'id' ? 'ideal' : 'perfect'})
              </text>
              {prevalence <= geometry.maxDomain && (
                <text
                  x={geometry.margin.left + 10}
                  y={geometry.yScale(prevalence) - 5}
                  textAnchor="start"
                  fontSize={9}
                  fontFamily="var(--font-mono)"
                  fill="var(--color-onset)"
                >
                  {lang === 'id' ? 'Prevalensi aktual' : 'Observed rate'}:{' '}
                  {formatPercent(prevalence, lang, 1)}
                </text>
              )}
            </g>

            {/* Luminous Circular Nodes Scaled Subtly by Sample Size n */}
            {selectedModels.map((modelKey) => {
              const bins = binsByModel.get(modelKey) ?? [];
              const colorHex = getModelColor(modelKey, theme);
              const shortName = getModelLabel(modelKey, lang, 'short');

              return bins.map((b) => {
                const cx = geometry.xScale(b.predicted);
                const cy = geometry.yScale(b.observed);
                const isHovered =
                  hoveredBin?.model === b.model && hoveredBin?.bin === b.bin;
                const nodeR = 3.6 + Math.sqrt(b.n / maxBinN) * 3.2;
                const ariaText = `${shortName} · ${lang === 'id' ? 'Kelompok' : 'Bin'} ${b.bin + 1} (n=${b.n}): ${lang === 'id' ? 'prediksi' : 'predicted'} ${formatPercent(b.predicted, lang, 1)}, ${lang === 'id' ? 'aktual' : 'observed'} ${formatPercent(b.observed, lang, 1)}`;

                return (
                  <g
                    key={`${b.model}-${b.bin}`}
                    role="button"
                    tabIndex={0}
                    aria-label={ariaText}
                    className="cursor-pointer focus:outline-none"
                    onMouseEnter={() => setHoveredBin(b)}
                    onMouseLeave={() => setHoveredBin(null)}
                    onFocus={() => setHoveredBin(b)}
                    onBlur={() => setHoveredBin(null)}
                  >
                    <circle cx={cx} cy={cy} r={10} fill="transparent" />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? nodeR + 5 : nodeR + 3}
                      fill={colorHex}
                      fillOpacity={isHovered ? 0.3 : 0.16}
                      pointerEvents="none"
                    />
                    <circle
                      cx={cx}
                      cy={cy}
                      r={isHovered ? nodeR + 1.5 : nodeR}
                      fill={colorHex}
                      stroke="var(--bg-surface)"
                      strokeWidth={1.6}
                      pointerEvents="none"
                    />
                    <title>{ariaText}</title>
                  </g>
                );
              });
            })}

            {/* Axis Titles */}
            <g pointerEvents="none">
              <text
                x={geometry.margin.left + geometry.plotSize / 2}
                y={geometry.height - 8}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="var(--ink-secondary)"
              >
                {lang === 'id' ? 'Rata-rata peluang prediksi' : 'Mean predicted probability'}
              </text>
              <text
                x={14}
                y={geometry.margin.top + geometry.plotSize / 2}
                textAnchor="middle"
                fontSize={11}
                fontWeight={600}
                fill="var(--ink-secondary)"
                transform={`rotate(-90 14 ${geometry.margin.top + geometry.plotSize / 2})`}
              >
                {lang === 'id' ? 'Frekuensi awal episode aktual' : 'Observed onset frequency'}
              </text>
            </g>
          </svg>
        </div>

        {/* Right Side: Whisper-Quiet Prevalence Callout + Bin Readout + Borderless Benchmark Table */}
        <div className="min-w-0 space-y-4">
          <div
            className="flex items-start gap-2.5 rounded-2xl px-3.5 py-2.5 text-xs"
            style={{
              backgroundColor: prevalenceExceeds
                ? 'var(--color-warning-bg)'
                : 'var(--bg-subtle)',
              color: prevalenceExceeds ? 'var(--color-warning)' : 'var(--ink-secondary)',
            }}
          >
            <Info className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="leading-relaxed">
              {prevalenceExceeds
                ? lang === 'id'
                  ? `Frekuensi awal episode aktual (${formatPercent(prevalence, lang, 1)}) masih melampaui rata-rata prediksi ${ridgeShort} (${formatPercent(ridgeMeanPred, lang, 1)}) dan ${l2Short} (${formatPercent(l2MeanPred, lang, 1)}) — namun ${ridgeShort} memangkas kesalahan Brier sebesar ${formatPercent((ridgeBrier - baselineBrier) / baselineBrier, lang, 1)}.`
                  : `Observed onset prevalence (${formatPercent(prevalence, lang, 1)}) exceeds mean predictions for both ${ridgeShort} (${formatPercent(ridgeMeanPred, lang, 1)}) and ${l2Short} (${formatPercent(l2MeanPred, lang, 1)}) — while ${ridgeShort} lowers Brier error by ${formatPercent((ridgeBrier - baselineBrier) / baselineBrier, lang, 1)}.`
                : lang === 'id'
                  ? `Pada cakupan terbatas ini, prevalensi aktual adalah ${formatPercent(prevalence, lang, 1)} (1 kejadian dari ${formatInt(metrics.V2.n, lang)} malam) dibanding rata-rata prediksi ${ridgeShort} (${formatPercent(ridgeMeanPred, lang, 1)}) dan ${l2Short} (${formatPercent(l2MeanPred, lang, 1)}).`
                  : `Under this restricted scope, observed prevalence is ${formatPercent(prevalence, lang, 1)} (1 onset in ${formatInt(metrics.V2.n, lang)} nights) vs mean predictions for ${ridgeShort} (${formatPercent(ridgeMeanPred, lang, 1)}) and ${l2Short} (${formatPercent(l2MeanPred, lang, 1)}).`}
            </span>
          </div>

          {/* Borderless Bin Readout */}
          <div className="space-y-2 text-xs" aria-live="polite">
            <div
              className="text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{ color: 'var(--ink-muted)' }}
            >
              {lang === 'id' ? 'Inspeksi Kelompok Kuantil' : 'Quantile Bin Inspection'}
            </div>
            {hoveredBin ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Model / Kelompok' : 'Model / Bin'}
                  </div>
                  <div className="font-semibold" style={{ color: getModelColor(hoveredBin.model) }}>
                    {getModelLabel(hoveredBin.model, lang, 'short')} #{hoveredBin.bin + 1}
                  </div>
                </div>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Sampel (n)' : 'Samples (n)'}
                  </div>
                  <div className="tabular-nums font-semibold">
                    {formatInt(hoveredBin.n, lang)} {lang === 'id' ? 'malam' : 'nights'}
                  </div>
                </div>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Rata-rata Prediksi' : 'Mean Predicted'}
                  </div>
                  <div className="tabular-nums font-semibold">
                    {formatPercent(hoveredBin.predicted, lang, 1)}
                  </div>
                </div>
                <div>
                  <div className="text-[10px]" style={{ color: 'var(--ink-muted)' }}>
                    {lang === 'id' ? 'Frekuensi Aktual' : 'Observed Rate'}
                  </div>
                  <div className="tabular-nums font-semibold">
                    {formatPercent(hoveredBin.observed, lang, 1)}
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-[11px]" style={{ color: 'var(--ink-secondary)' }}>
                {lang === 'id'
                  ? 'Sorot atau tab ke titik kuantil pada diagram 1:1 (ukuran lingkaran sebanding dengan n) untuk memeriksa nilai prediksi dan aktual.'
                  : 'Hover or focus any quantile bin node in the 1:1 diagram (node radius scales with sample count n) to inspect predicted vs observed rates.'}
              </p>
            )}
          </div>

          <div className="specular-divider" />

          {/* Clean Borderless-Hairline 6-Model Probabilistic Benchmark Table */}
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
                    Brier ↓
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    {lang === 'id' ? 'Δ Brier' : 'Δ Brier'}
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    AP ↑
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    PR-AUC ↑
                  </th>
                  <th scope="col" className="px-2.5 py-2 text-right font-semibold">
                    ROC-AUC ↑
                  </th>
                  <th scope="col" className="py-2 pl-3 text-right font-semibold">
                    {lang === 'id' ? 'Pred / Prev' : 'Pred / Prev'}
                  </th>
                </tr>
              </thead>
              <tbody>
                {PROB_MODEL_KEYS.map((key) => {
                  const m = metrics[key];
                  const brierDeltaPct =
                    key === 'V1_B' ? null : ((m.brier - baselineBrier) / baselineBrier) * 100;
                  const isBestBrier = Math.abs(m.brier - bestBrier) < 1e-9;
                  const isBestAp = Math.abs(m.average_precision - bestAp) < 1e-9;
                  const isBestRoc = Math.abs(m.roc_auc - bestRoc) < 1e-9;
                  const dotColor = getModelColor(key, theme);

                  return (
                    <tr
                      key={key}
                      className="border-b transition-colors last:border-b-0 hover:bg-black/[0.02] dark:hover:bg-white/[0.025]"
                      style={{ borderColor: 'var(--border-hairline)' }}
                    >
                      <th scope="row" className="py-2 pr-3 font-medium">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-2 w-2 shrink-0 rounded-full"
                            style={{
                              backgroundColor: dotColor,
                              boxShadow:
                                key === 'V2' || key === 'V1_B'
                                  ? `0 0 8px ${dotColor}`
                                  : 'none',
                            }}
                            aria-hidden="true"
                          />
                          <span>{getModelLabel(key, lang, 'short')}</span>
                        </div>
                      </th>
                      <td
                        className={`tabular-nums px-2.5 py-2 text-right ${
                          isBestBrier ? 'font-semibold' : ''
                        }`}
                        style={{
                          color: isBestBrier ? 'var(--color-verified-ok)' : 'var(--ink-primary)',
                        }}
                      >
                        {formatNumber(m.brier, lang, 4)}
                      </td>
                      <td
                        className="tabular-nums px-2.5 py-2 text-right"
                        style={{
                          color:
                            brierDeltaPct !== null && brierDeltaPct < 0
                              ? 'var(--color-verified-ok)'
                              : 'var(--ink-secondary)',
                        }}
                      >
                        {brierDeltaPct === null
                          ? lang === 'id'
                            ? 'acuan'
                            : 'ref'
                          : formatSignedDelta(brierDeltaPct, lang, 1, '%')}
                      </td>
                      <td
                        className={`tabular-nums px-2.5 py-2 text-right ${
                          isBestAp ? 'font-semibold' : ''
                        }`}
                      >
                        {formatNumber(m.average_precision, lang, 3)}
                      </td>
                      <td className="tabular-nums px-2.5 py-2 text-right">
                        {formatNumber(m.pr_auc_trapezoid, lang, 3)}
                      </td>
                      <td
                        className={`tabular-nums px-2.5 py-2 text-right ${
                          isBestRoc ? 'font-semibold' : ''
                        }`}
                      >
                        {formatNumber(m.roc_auc, lang, 3)}
                      </td>
                      <td className="tabular-nums py-2 pl-3 text-right whitespace-nowrap">
                        {formatPercent(m.mean_prediction, lang, 1)}{' '}
                        <span style={{ color: 'var(--ink-muted)' }}>
                          / {formatPercent(m.prevalence, lang, 1)}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </ChartCard>
  );
}
