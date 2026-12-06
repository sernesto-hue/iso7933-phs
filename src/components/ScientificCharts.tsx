import React, { useMemo, useState } from 'react';
import { PHSResult, TimeSeriesPoint } from '../lib/iso7933';

interface ScientificChartsProps {
  result: PHSResult;
}

interface LineSeriesSpec {
  key: string;
  label: string;
  color: string;
  dash?: string;
  strokeWidth?: number;
  getValue: (p: TimeSeriesPoint) => number;
}

interface ChartCardProps {
  title: string;
  unit: string;
  series: TimeSeriesPoint[];
  lines: LineSeriesSpec[];
  yMin: number;
  yMax: number;
  threshold?: { value: number; label: string; color: string };
  verticalMarker?: { time: number; label: string; color: string };
  hoveredTime: number | null;
  onHoverTime: (t: number | null) => void;
  formatValue?: (v: number) => string;
}

function buildPolyline(
  points: TimeSeriesPoint[],
  getValue: (p: TimeSeriesPoint) => number,
  maxTime: number,
  yMin: number,
  yMax: number,
  padL: number,
  padT: number,
  plotW: number,
  plotH: number
): string {
  const n = points.length;
  if (n === 0) return '';
  const step = n > 240 ? Math.ceil(n / 240) : 1;
  const coords: string[] = [];

  for (let i = 0; i < n; i += step) {
    const pt = points[i];
    const x = padL + (pt.time / Math.max(maxTime, 1)) * plotW;
    const clampedY = Math.max(yMin, Math.min(yMax, getValue(pt)));
    const y = padT + plotH - ((clampedY - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;
    coords.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }

  // Toujours inclure le dernier point exact
  const last = points[n - 1];
  const lx = padL + (last.time / Math.max(maxTime, 1)) * plotW;
  const lyVal = Math.max(yMin, Math.min(yMax, getValue(last)));
  const ly = padT + plotH - ((lyVal - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;
  coords.push(`${lx.toFixed(1)},${ly.toFixed(1)}`);

  return coords.join(' ');
}

const MultiLineChart: React.FC<ChartCardProps> = ({
  title,
  unit,
  series,
  lines,
  yMin,
  yMax,
  threshold,
  verticalMarker,
  hoveredTime,
  onHoverTime,
  formatValue = (v) => v.toFixed(1),
}) => {
  const W = 540;
  const H = 228;
  const padL = 48;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const plotW = W - padL - padR;
  const plotH = H - padT - padB;

  const maxTime = series.length > 0 ? series[series.length - 1].time : 1;

  const yTicks = useMemo(() => {
    const count = 4;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(yMin + ((yMax - yMin) * i) / count);
    }
    return ticks;
  }, [yMin, yMax]);

  const xTicks = useMemo(() => {
    const count = 4;
    const ticks: number[] = [];
    for (let i = 0; i <= count; i++) {
      ticks.push(Math.round((maxTime * i) / count));
    }
    return ticks;
  }, [maxTime]);

  const activePoint = useMemo(() => {
    if (series.length === 0) return null;
    if (hoveredTime === null) return series[series.length - 1];
    const idx = Math.max(0, Math.min(series.length - 1, hoveredTime - 1));
    return series[idx];
  }, [series, hoveredTime]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const frac = Math.max(0, Math.min(1, (relX - padL) / plotW));
    const t = Math.max(1, Math.min(maxTime, Math.round(frac * maxTime)));
    onHoverTime(t);
  };

  const toX = (t: number) => padL + (t / Math.max(maxTime, 1)) * plotW;
  const toY = (v: number) => {
    const clamped = Math.max(yMin, Math.min(yMax, v));
    return padT + plotH - ((clamped - yMin) / Math.max(yMax - yMin, 1e-6)) * plotH;
  };

  return (
    <div className="bg-white border border-slate-200 rounded-md p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2 mb-2.5">
        <div>
          <h3 className="text-[13px] font-semibold text-slate-900">{title}</h3>
          <p className="text-[11px] font-mono text-slate-500">
            Unité : {unit} ·{' '}
            {hoveredTime !== null
              ? `curseur t = ${hoveredTime} min`
              : `fin t = ${maxTime} min`}
          </p>
        </div>

        {/* Légende synchronisée avec valeurs instantanées */}
        {activePoint && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-mono tabular-nums">
            {lines.map((line) => (
              <span key={line.key} className="inline-flex items-center gap-1.5 text-slate-700">
                <span
                  className="inline-block w-2.5 h-0.5"
                  style={{ backgroundColor: line.color }}
                />
                <span className="text-slate-500">{line.label}</span>
                <strong className="text-slate-900">
                  {formatValue(line.getValue(activePoint))}
                </strong>
              </span>
            ))}
          </div>
        )}
      </div>

      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full h-auto block cursor-crosshair select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => onHoverTime(null)}
        role="img"
        aria-label={title}
      >
        {/* Grille horizontale */}
        {yTicks.map((tick, idx) => {
          const y = toY(tick);
          return (
            <g key={idx}>
              <line
                x1={padL}
                y1={y}
                x2={padL + plotW}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padL - 7}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-500 font-mono"
                fontSize="10"
              >
                {yMax - yMin <= 10 ? tick.toFixed(1) : Math.round(tick)}
              </text>
            </g>
          );
        })}

        {/* Grille verticale & axe X */}
        {xTicks.map((tick, idx) => {
          const x = toX(tick);
          return (
            <g key={idx}>
              <line
                x1={x}
                y1={padT}
                x2={x}
                y2={padT + plotH}
                stroke="#f1f5f9"
                strokeWidth="1"
              />
              <text
                x={x}
                y={H - 8}
                textAnchor="middle"
                className="fill-slate-500 font-mono"
                fontSize="10"
              >
                {tick} min
              </text>
            </g>
          );
        })}

        {/* Cadre axes */}
        <line
          x1={padL}
          y1={padT}
          x2={padL}
          y2={padT + plotH}
          stroke="#cbd5e1"
          strokeWidth="1"
        />
        <line
          x1={padL}
          y1={padT + plotH}
          x2={padL + plotW}
          y2={padT + plotH}
          stroke="#cbd5e1"
          strokeWidth="1"
        />

        {/* Seuil horizontal (Annexe B) */}
        {threshold && threshold.value >= yMin && threshold.value <= yMax && (
          <g>
            <line
              x1={padL}
              y1={toY(threshold.value)}
              x2={padL + plotW}
              y2={toY(threshold.value)}
              stroke={threshold.color}
              strokeWidth="1.25"
              strokeDasharray="5 4"
            />
            <text
              x={padL + plotW - 4}
              y={Math.max(padT + 10, toY(threshold.value) - 4)}
              textAnchor="end"
              fill={threshold.color}
              className="font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              {threshold.label}
            </text>
          </g>
        )}

        {/* Marqueur vertical Dlim */}
        {verticalMarker && (
          <g>
            <line
              x1={toX(verticalMarker.time)}
              y1={padT}
              x2={toX(verticalMarker.time)}
              y2={padT + plotH}
              stroke={verticalMarker.color}
              strokeWidth="1.25"
              strokeDasharray="3 3"
            />
            <text
              x={Math.min(padL + plotW - 4, toX(verticalMarker.time) + 4)}
              y={padT + 12}
              textAnchor={toX(verticalMarker.time) > padL + plotW - 90 ? 'end' : 'start'}
              fill={verticalMarker.color}
              className="font-mono"
              fontSize="9.5"
              fontWeight="600"
            >
              {verticalMarker.label}
            </text>
          </g>
        )}

        {/* Courbes */}
        {lines.map((line) => (
          <polyline
            key={line.key}
            fill="none"
            stroke={line.color}
            strokeWidth={line.strokeWidth ?? 1.8}
            strokeDasharray={line.dash}
            strokeLinejoin="round"
            points={buildPolyline(
              series,
              line.getValue,
              maxTime,
              yMin,
              yMax,
              padL,
              padT,
              plotW,
              plotH
            )}
          />
        ))}

        {/* Réticule synchronisé au survol */}
        {hoveredTime !== null && activePoint && (
          <g>
            <line
              x1={toX(activePoint.time)}
              y1={padT}
              x2={toX(activePoint.time)}
              y2={padT + plotH}
              stroke="#0f172a"
              strokeWidth="1"
              strokeOpacity="0.45"
            />
            {lines.map((line) => (
              <circle
                key={line.key}
                cx={toX(activePoint.time)}
                cy={toY(line.getValue(activePoint))}
                r="3.2"
                fill={line.color}
                stroke="#ffffff"
                strokeWidth="1.2"
              />
            ))}
          </g>
        )}
      </svg>
    </div>
  );
};

export const ScientificCharts: React.FC<ScientificChartsProps> = ({ result }) => {
  const [hoveredTime, setHoveredTime] = useState<number | null>(null);

  const activePoint = useMemo(() => {
    if (result.series.length === 0) return null;
    if (hoveredTime === null) return result.series[result.series.length - 1];
    const idx = Math.max(0, Math.min(result.series.length - 1, hoveredTime - 1));
    return result.series[idx];
  }, [result.series, hoveredTime]);

  const swMaxY = useMemo(() => {
    const peak = Math.max(
      result.SWmax * 1.12,
      result.SWreqMax * 1.1,
      result.Ereq * 1.1,
      100
    );
    return Math.ceil(peak / 50) * 50;
  }, [result.SWmax, result.SWreqMax, result.Ereq]);

  const tempBounds = useMemo(() => {
    let minT = 33.5;
    let maxT = 38.6;
    for (const p of result.series) {
      if (p.Tsk < minT) minT = p.Tsk;
      if (p.Tre > maxT) maxT = p.Tre;
      if (p.Tcr > maxT) maxT = p.Tcr;
    }
    return {
      min: Math.floor((minT - 0.4) * 2) / 2,
      max: Math.ceil((maxT + 0.4) * 2) / 2,
    };
  }, [result.series]);

  const lossMaxY = useMemo(() => {
    const peak = Math.max(result.SWtotg * 1.1, result.Dmax * 1.15, 500);
    return Math.ceil(peak / 500) * 500;
  }, [result.SWtotg, result.Dmax]);

  // Bilan thermique à l'instant courant (survolé ou final)
  const balanceItems = useMemo(() => {
    if (!activePoint) return [];
    // Convention bilan thermique sur le sujet : + = apport de chaleur, - = perte de chaleur
    const items = [
      { label: 'Métabolisme (M)', value: result.Met, detail: 'Production interne' },
      { label: 'Convection (C)', value: -activePoint.Conv, detail: activePoint.Conv < 0 ? 'Gain convectif (ta > tcl)' : 'Perte convective' },
      { label: 'Rayonnement (R)', value: -activePoint.Rad, detail: activePoint.Rad < 0 ? 'Gain radiatif (tr > tcl)' : 'Perte radiative' },
      { label: 'Respiration (Cres+Eres)', value: -(activePoint.Cres + activePoint.Eres), detail: 'Échanges respiratoires' },
      { label: 'Évaporation (Ep)', value: -activePoint.Ep, detail: `wp = ${activePoint.wp.toFixed(2)}` },
      { label: 'Stockage net (dS)', value: activePoint.dStorage, detail: activePoint.dStorage > 0.5 ? 'Accumulation' : 'Équilibre' },
    ];
    return items;
  }, [activePoint, result.Met]);

  const maxAbsFlux = useMemo(() => {
    const maxVal = balanceItems.reduce((acc, it) => Math.max(acc, Math.abs(it.value)), 50);
    return Math.ceil(maxVal / 50) * 50;
  }, [balanceItems]);

  return (
    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
      {/* 1. Indice de sudation requise & débits */}
      <MultiLineChart
        title="Débits sudoraux et évaporatifs (SWreq, SWp, Ereq)"
        unit="W/m²"
        series={result.series}
        yMin={0}
        yMax={swMaxY}
        threshold={{
          value: result.SWmax,
          label: `SWmax = ${result.SWmax} W/m²`,
          color: '#dc2626',
        }}
        hoveredTime={hoveredTime}
        onHoverTime={setHoveredTime}
        formatValue={(v) => `${v.toFixed(0)}`}
        lines={[
          {
            key: 'swreq',
            label: 'SWreq',
            color: '#d97706',
            strokeWidth: 2.1,
            getValue: (p) => p.SWreq,
          },
          {
            key: 'swp',
            label: 'SWp',
            color: '#2563eb',
            strokeWidth: 1.8,
            getValue: (p) => p.SWp,
          },
          {
            key: 'ereq',
            label: 'Ereq',
            color: '#64748b',
            dash: '4 3',
            strokeWidth: 1.4,
            getValue: (p) => p.Ereq,
          },
        ]}
      />

      {/* 2. Températures corporelles */}
      <MultiLineChart
        title="Évolution des températures corporelles (tre, tcr, tsk)"
        unit="°C"
        series={result.series}
        yMin={tempBounds.min}
        yMax={tempBounds.max}
        threshold={{
          value: result.treMax,
          label: `Limite B.6 : ${result.treMax.toFixed(1)} °C`,
          color: '#dc2626',
        }}
        verticalMarker={
          result.Dlimtcr !== null
            ? {
                time: result.Dlimtcr,
                label: `Dlim,tre = ${result.Dlimtcr} min`,
                color: '#0f172a',
              }
            : undefined
        }
        hoveredTime={hoveredTime}
        onHoverTime={setHoveredTime}
        formatValue={(v) => `${v.toFixed(2)}°`}
        lines={[
          {
            key: 'tre',
            label: 'tre',
            color: '#dc2626',
            strokeWidth: 2.1,
            getValue: (p) => p.Tre,
          },
          {
            key: 'tcr',
            label: 'tcr',
            color: '#2563eb',
            strokeWidth: 1.6,
            getValue: (p) => p.Tcr,
          },
          {
            key: 'tsk',
            label: 'tsk',
            color: '#0d9488',
            strokeWidth: 1.6,
            getValue: (p) => p.Tsk,
          },
        ]}
      />

      {/* 3. Perte hydrique cumulée */}
      <MultiLineChart
        title="Perte hydrique cumulée (Dtot)"
        unit="g"
        series={result.series}
        yMin={0}
        yMax={lossMaxY}
        threshold={{
          value: result.Dmax,
          label: `Limite B.5 : ${result.Dmax.toFixed(0)} g`,
          color: '#dc2626',
        }}
        verticalMarker={
          result.Dlimloss !== null
            ? {
                time: result.Dlimloss,
                label: `Dlim,loss = ${result.Dlimloss} min`,
                color: '#0f172a',
              }
            : undefined
        }
        hoveredTime={hoveredTime}
        onHoverTime={setHoveredTime}
        formatValue={(v) => `${v.toFixed(0)} g`}
        lines={[
          {
            key: 'swtotg',
            label: 'Dtot',
            color: '#0d9488',
            strokeWidth: 2.1,
            getValue: (p) => p.SWtotg,
          },
        ]}
      />

      {/* 4. Bilan thermique instantané & propriétés dynamiques */}
      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-baseline justify-between gap-2 mb-3">
            <div>
              <h3 className="text-[13px] font-semibold text-slate-900">
                Bilan des échanges thermiques
              </h3>
              <p className="text-[11px] font-mono text-slate-500">
                W/m² (+ gain corporel / − perte) · t ={' '}
                {activePoint ? activePoint.time : result.series.length} min
              </p>
            </div>
            {activePoint && (
              <span className="text-[11px] font-mono tabular-nums text-slate-600">
                E<sub>max</sub> = {activePoint.Emax.toFixed(0)} W/m² · η<sub>ev</sub> ={' '}
                {activePoint.Eveff.toFixed(2)}
              </span>
            )}
          </div>

          <div className="space-y-2.5">
            {balanceItems.map((item) => {
              const pct = Math.min(100, (Math.abs(item.value) / maxAbsFlux) * 100);
              const isGain = item.value >= 0;
              return (
                <div key={item.label} className="grid grid-cols-[152px_1fr_64px] items-center gap-2.5 text-xs">
                  <span className="text-slate-700 font-medium truncate" title={item.detail}>
                    {item.label}
                  </span>
                  <div className="h-3.5 bg-slate-100 rounded-sm relative overflow-hidden flex items-center">
                    <div className="absolute left-1/2 top-0 bottom-0 w-px bg-slate-300" />
                    <div
                      className={`h-2.5 rounded-[1px] absolute ${
                        item.label.includes('Stockage')
                          ? isGain
                            ? 'bg-amber-500'
                            : 'bg-emerald-600'
                          : isGain
                            ? 'bg-blue-600'
                            : 'bg-teal-600'
                      }`}
                      style={
                        isGain
                          ? { left: '50%', width: `${pct / 2}%` }
                          : { right: '50%', width: `${pct / 2}%` }
                      }
                    />
                  </div>
                  <span
                    className={`text-right font-mono tabular-nums font-medium ${
                      isGain ? 'text-slate-900' : 'text-teal-700'
                    }`}
                  >
                    {item.value >= 0 ? '+' : ''}
                    {item.value.toFixed(1)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Synthèse vestimentaire dynamique en pied de graphe (unboxed) */}
        <div className="mt-4 pt-3 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono tabular-nums text-slate-600">
          <div>
            <span className="block text-slate-400">Icl,dyn</span>
            <strong className="text-slate-900">{result.Icldyn.toFixed(3)} m²·K/W</strong>
          </div>
          <div>
            <span className="block text-slate-400">Rt,dyn</span>
            <strong className="text-slate-900">{result.Rtdyn.toFixed(4)} m²·kPa/W</strong>
          </div>
          <div>
            <span className="block text-slate-400">im,dyn</span>
            <strong className="text-slate-900">{result.imdyn.toFixed(3)}</strong>
          </div>
          <div>
            <span className="block text-slate-400">wreq / wp</span>
            <strong className="text-slate-900">
              {activePoint ? activePoint.wreq.toFixed(2) : result.wreq.toFixed(2)} /{' '}
              {activePoint ? activePoint.wp.toFixed(2) : result.wp.toFixed(2)}
            </strong>
          </div>
        </div>
      </div>
    </div>
  );
};
