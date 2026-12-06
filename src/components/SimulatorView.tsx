import React from 'react';
import { PHSParams, PHSResult } from '../lib/iso7933';
import { ScientificCharts } from './ScientificCharts';

interface SimulatorViewProps {
  params: PHSParams;
  result: PHSResult;
}

export const SimulatorView: React.FC<SimulatorViewProps> = ({ params, result }) => {
  const swRatio = result.SWreq / Math.max(result.SWmax, 1);
  const swStatus =
    swRatio >= 0.99
      ? { glyph: '✖', text: 'Plafond SWmax atteint', tone: 'text-red-600' }
      : swRatio >= 0.75
        ? { glyph: '▲', text: 'Contrainte sudorale élevée', tone: 'text-amber-600' }
        : { glyph: '●', text: 'Dans la capacité sudorale', tone: 'text-emerald-600' };

  const dlimLabel =
    result.DlimMin !== null ? `${result.DlimMin}` : `> ${params.Duration}`;
  const dlimReason =
    result.limitingFactor === 'none'
      ? { glyph: '●', text: 'Aucune limite atteinte', tone: 'text-emerald-600' }
      : result.limitingFactor === 'tre'
        ? { glyph: '✖', text: 'Limité par tre (38,0 °C)', tone: 'text-red-600' }
        : result.limitingFactor === 'loss'
          ? { glyph: '▲', text: 'Limité par perte hydrique', tone: 'text-amber-600' }
          : { glyph: '✖', text: 'Limité par tre et déshydratation', tone: 'text-red-600' };

  const treStatus =
    result.Tre >= result.treMax
      ? { glyph: '✖', text: `Seuil ${result.treMax.toFixed(1)} °C dépassé`, tone: 'text-red-600' }
      : result.Tre >= 37.6
        ? { glyph: '▲', text: 'Proche du critère B.6', tone: 'text-amber-600' }
        : { glyph: '●', text: `Sous la limite ${result.treMax.toFixed(1)} °C`, tone: 'text-emerald-600' };

  const lossStatus =
    result.SWtotg >= result.Dmax
      ? {
          glyph: '✖',
          text: `Dépassé (limite ${result.Dmax.toFixed(0)} g)`,
          tone: 'text-red-600',
        }
      : result.SWtotg >= result.Dmax * 0.8
        ? {
            glyph: '▲',
            text: `${Math.round((result.SWtotg / result.Dmax) * 100)} % de Dmax (${result.Dmax.toFixed(0)} g)`,
            tone: 'text-amber-600',
          }
        : {
            glyph: '●',
            text: `${Math.round((result.SWtotg / result.Dmax) * 100)} % de Dmax (${result.Dmax.toFixed(0)} g)`,
            tone: 'text-emerald-600',
          };

  const outOfRange = result.validityChecks.filter((c) => !c.valid);

  return (
    <div className="space-y-5">
      {/* Bandeau KPI 4 colonnes (structure flat avec séparateurs fins) */}
      <section
        aria-label="Indicateurs principaux ISO 7933"
        className="bg-white border border-slate-200 rounded-md grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-slate-200"
      >
        {/* KPI 1 : Indice de sudation requise */}
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">
            Indice de sudation requise (SW<sub>req</sub>)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900">
              {result.SWreq.toFixed(1)}
            </span>
            <span className="text-xs text-slate-500">W/m²</span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-sm font-medium text-slate-700">
              {result.SWreqGh.toFixed(0)} g/h
            </span>
          </div>
          <div className="mt-1.5 flex items-center justify-between text-[11px]">
            <span className={`font-medium ${swStatus.tone}`}>
              {swStatus.glyph} {swStatus.text}
            </span>
            <span className="font-mono tabular-nums text-slate-500">
              w<sub>req</sub>={result.wreq.toFixed(2)}
            </span>
          </div>
        </div>

        {/* KPI 2 : Durée limite d'exposition */}
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">
            Durée limite admissible (D<sub>lim</sub>)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900">{dlimLabel}</span>
            <span className="text-xs text-slate-500">min</span>
            {result.DlimMin !== null && (
              <>
                <span className="text-xs text-slate-400">·</span>
                <span className="text-sm font-medium text-slate-700">
                  {(result.DlimMin / 60).toFixed(1)} h
                </span>
              </>
            )}
          </div>
          <div className="mt-1.5 text-[11px]">
            <span className={`font-medium ${dlimReason.tone}`}>
              {dlimReason.glyph} {dlimReason.text}
            </span>
          </div>
        </div>

        {/* KPI 3 : Température rectale finale */}
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">
            Température rectale finale (t<sub>re</sub>)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900">
              {result.Tre.toFixed(2)}
            </span>
            <span className="text-xs text-slate-500">°C</span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500">
              t<sub>sk</sub>={result.Tsk.toFixed(1)}°C
            </span>
          </div>
          <div className="mt-1.5 text-[11px]">
            <span className={`font-medium ${treStatus.tone}`}>
              {treStatus.glyph} {treStatus.text}
            </span>
          </div>
        </div>

        {/* KPI 4 : Perte hydrique cumulée */}
        <div className="p-4">
          <div className="text-xs font-medium text-slate-500">
            Perte hydrique cumulée (D<sub>tot</sub>)
          </div>
          <div className="mt-1.5 flex items-baseline gap-1.5 font-mono tabular-nums">
            <span className="text-2xl font-semibold text-slate-900">
              {result.SWtotg.toFixed(0)}
            </span>
            <span className="text-xs text-slate-500">g</span>
            <span className="text-xs text-slate-400">·</span>
            <span className="text-xs text-slate-500">
              SW<sub>p</sub>={result.SWpGh.toFixed(0)} g/h
            </span>
          </div>
          <div className="mt-1.5 text-[11px]">
            <span className={`font-medium ${lossStatus.tone}`}>
              {lossStatus.glyph} {lossStatus.text}
            </span>
          </div>
        </div>
      </section>

      {/* Barre de conformité Tableau A.1 ISO 7933:2023 (sans pills) */}
      <section className="bg-white border border-slate-200 rounded-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2">
          <span
            className={
              result.allValid
                ? 'font-semibold text-emerald-700'
                : 'font-semibold text-amber-700'
            }
          >
            {result.allValid
              ? '● Conforme au domaine de validité (Tableau A.1)'
              : `▲ ${outOfRange.length} paramètre${outOfRange.length > 1 ? 's' : ''} hors plage Tableau A.1`}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono tabular-nums text-[11px] text-slate-600">
          {result.validityChecks.map((check, i) => (
            <React.Fragment key={check.id}>
              {i > 0 && <span className="text-slate-300">·</span>}
              <span className={check.valid ? 'text-slate-600' : 'text-amber-700 font-semibold'}>
                {check.symbol}={check.value.toFixed(check.id === 'pa' || check.id === 'Icl' ? 2 : 1)}{' '}
                {check.unit}
                {!check.valid && ` [${check.min}–${check.max}]`}
              </span>
            </React.Fragment>
          ))}
        </div>
      </section>

      {/* Graphiques synchronisés */}
      <ScientificCharts result={result} />

      {/* Tableau récapitulatif compact des résultats intermédiaires */}
      <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 flex items-baseline justify-between">
          <h3 className="text-[13px] font-semibold text-slate-900">
            Synthèse numérique complète à t = {params.Duration} min
          </h3>
          <span className="text-[11px] font-mono text-slate-500">
            ISO 7933:2023 (Annexe B &amp; E) · ISO 7726:1998
          </span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 px-4 font-medium">Grandeur</th>
                <th className="py-2 px-4 font-medium">Symbole</th>
                <th className="py-2 px-4 font-medium text-right">Valeur</th>
                <th className="py-2 px-4 font-medium">Seuil / Référence</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">Sudation requise (finale / pic)</td>
                <td className="py-2 px-4 text-slate-500">SWreq</td>
                <td className="py-2 px-4 text-right font-semibold text-slate-900">
                  {result.SWreq.toFixed(1)} W/m² ({result.SWreqGh.toFixed(0)} g/h)
                </td>
                <td className="py-2 px-4 text-slate-500">
                  SWmax = {result.SWmax} W/m² · pic {result.SWreqMax.toFixed(1)} W/m²
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">Sudation prévisible</td>
                <td className="py-2 px-4 text-slate-500">SWp</td>
                <td className="py-2 px-4 text-right text-slate-900">
                  {result.SWp.toFixed(1)} W/m² ({result.SWpGh.toFixed(0)} g/h)
                </td>
                <td className="py-2 px-4 text-slate-500">
                  Constante de temps τ = 10 min
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">Évaporation requise / maximale / prévisible</td>
                <td className="py-2 px-4 text-slate-500">Ereq / Emax / Ep</td>
                <td className="py-2 px-4 text-right text-slate-900">
                  {result.Ereq.toFixed(1)} / {result.Emax.toFixed(1)} / {result.Ep.toFixed(1)} W/m²
                </td>
                <td className="py-2 px-4 text-slate-500">
                  wreq = {result.wreq.toFixed(2)} · wp = {result.wp.toFixed(2)} (wmax = {result.wmax.toFixed(2)})
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">Températures corporelles finales</td>
                <td className="py-2 px-4 text-slate-500">tre / tcr / tsk / tcl</td>
                <td className="py-2 px-4 text-right text-slate-900">
                  {result.Tre.toFixed(2)} / {result.Tcr.toFixed(2)} / {result.Tsk.toFixed(2)} / {result.Tcl.toFixed(2)} °C
                </td>
                <td className="py-2 px-4 text-slate-500">
                  Critère B.6 : tre ≤ 38,0 °C
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">Durées limites calculées</td>
                <td className="py-2 px-4 text-slate-500">Dlim,tre / Dlim,loss</td>
                <td className="py-2 px-4 text-right text-slate-900">
                  {result.Dlimtcr !== null ? `${result.Dlimtcr} min` : 'Non atteinte'} /{' '}
                  {result.Dlimloss !== null ? `${result.Dlimloss} min` : 'Non atteinte'}
                </td>
                <td className="py-2 px-4 text-slate-500">
                  Dmax = {result.Dmax.toFixed(0)} g ({params.Drink === 1 ? '5 %' : '3 %'} masse)
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
