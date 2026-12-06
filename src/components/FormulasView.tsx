import React from 'react';
import { PHSParams, PHSResult } from '../lib/iso7933';

interface FormulasViewProps {
  params: PHSParams;
  result: PHSResult;
}

interface FormulaRow {
  title: string;
  ref: string;
  equation: string;
  liveValue: string;
  note: string;
}

export const FormulasView: React.FC<FormulasViewProps> = ({ params, result }) => {
  const formulas: FormulaRow[] = [
    {
      title: 'Surface corporelle (DuBois)',
      ref: 'ISO 7933 §5.1',
      equation: 'ADu = 0,202 × m^0,425 × H^0,725',
      liveValue: `ADu = ${result.Adu.toFixed(3)} m²`,
      note: `m = ${params.Weight} kg, H = ${params.Height.toFixed(2)} m · capacité thermique aux = 3490·m/ADu`,
    },
    {
      title: 'Température moyenne de rayonnement (globe noir)',
      ref: 'ISO 7726:1998',
      equation:
        'tr = [ (tg + 273,15)^4 + max(1,10×10^8·va^0,6/(εg·D^0,4) ; 0,25×10^8/εg·(|tg−ta|/D)^0,25)·(tg − ta) ]^0,25 − 273,15',
      liveValue: `tr = ${result.Tr.toFixed(2)} °C (${result.TrConvRegime === 'forced' ? 'forcée' : 'naturelle'})`,
      note: `εg = 0,95, D = ${(params.Diam / 100).toFixed(2)} m, tg = ${params.Tg} °C, ta = ${params.Ta} °C`,
    },
    {
      title: 'Pression partielle de vapeur d’eau (Tetens)',
      ref: 'ISO 7933 §5.2',
      equation: 'pa = 0,6105 × exp(17,27·ta / (ta + 237,3)) × (HR / 100)',
      liveValue: `pa = ${result.Pa.toFixed(3)} kPa`,
      note: `ta = ${params.Ta} °C, HR = ${params.RH} %`,
    },
    {
      title: 'Isolation vestimentaire & évaporative dynamique',
      ref: 'ISO 7933 Annexe E',
      equation:
        'Itot,dyn = Itot,st × CORtot · CORe = (2,6·CORtot − 6,5)·CORtot + 4,9 · Rt,dyn = Itot,dyn / (im,dyn · 16,7)',
      liveValue: `Icl,dyn = ${result.Icldyn.toFixed(3)} m²·K/W · Rt,dyn = ${result.Rtdyn.toFixed(4)} m²·kPa/W`,
      note: `Vaux = min(var, 3,0) = ${Math.min(result.Var, 3).toFixed(2)} m/s · im,dyn = ${result.imdyn.toFixed(3)}`,
    },
    {
      title: 'Coefficient radiatif & température de surface vêtue',
      ref: 'ISO 7933 Annexe E',
      equation:
        'hr = FclR · 5,67×10^-8 · (Ar/ADu) · (A² + B²)(A + B), avec A = tcl + 273,15 et B = tr + 273,15',
      liveValue: `tcl = ${result.Tcl.toFixed(2)} °C · FclR = ${result.FclR.toFixed(3)}`,
      note: 'Forme factorisée algébriquement équivalente à (A⁴−B⁴)/(A−B), sans division par zéro si tcl = tr.',
    },
    {
      title: 'Évaporation requise et évaporation maximale',
      ref: 'ISO 7933 §5.3',
      equation:
        'Ereq = M − dStoreq − W − Cres − Eres − C − R   |   Emax = (psk − pa) / Rt,dyn',
      liveValue: `Ereq = ${result.Ereq.toFixed(1)} W/m² · Emax = ${result.Emax.toFixed(1)} W/m²`,
      note: `C = ${result.Conv.toFixed(1)}, R = ${result.Rad.toFixed(1)}, Cres = ${result.Cres.toFixed(1)}, Eres = ${result.Eres.toFixed(1)} W/m²`,
    },
    {
      title: 'Mouillure requise, efficacité évaporative & Indice SWreq',
      ref: 'ISO 7933 §5.4',
      equation:
        'wreq = Ereq / Emax · η = 1 − wreq²/2 (si wreq ≤ 1) ou (2 − wreq)²/2 (si 1 < wreq < 1,7) · SWreq = min(Ereq / η, SWmax)',
      liveValue: `SWreq = ${result.SWreq.toFixed(1)} W/m² (${result.SWreqGh.toFixed(0)} g/h) · wreq = ${result.wreq.toFixed(2)}`,
      note: `Conversion débit : 1 W/m² = (2,67 · ADu / 1,8) g/h · SWmax = ${result.SWmax} W/m²`,
    },
    {
      title: 'Débit sudoral prévisible & évaporation prévisible',
      ref: 'ISO 7933 §5.5',
      equation:
        'SWp(t) = SWp(t−1)·e^(-1/10) + SWreq·(1 − e^(-1/10)) · wp = min(wmax, −k + √(k² + 2)) avec k = Emax / SWp',
      liveValue: `SWp = ${result.SWp.toFixed(1)} W/m² · Ep = ${result.Ep.toFixed(1)} W/m² · wp = ${result.wp.toFixed(2)}`,
      note: `wmax = ${result.wmax.toFixed(2)} (${params.Accl === 1 ? 'sujet acclimaté' : 'non acclimaté'})`,
    },
    {
      title: 'Températures centrale (tcr), rectale (tre) & perte hydrique',
      ref: 'ISO 7933 §5.6 & B.5–B.6',
      equation:
        'tre(t) = tre(t−1) + (2·tcr − 1,962·tre(t−1) − 1,31) / 9 · Dtot = ∑(SWp + Eres) × (2,67·ADu / 1,8 / 60)',
      liveValue: `tre = ${result.Tre.toFixed(2)} °C · tcr = ${result.Tcr.toFixed(2)} °C · Dtot = ${result.SWtotg.toFixed(0)} g`,
      note: `Critères limites : tre ≤ 38,0 °C (B.6) et Dtot ≤ ${result.Dmax.toFixed(0)} g (${params.Drink === 1 ? '5 %' : '3 %'} masse corporelle, B.5)`,
    },
  ];

  return (
    <div className="space-y-5">
      {/* En-tête */}
      <div className="bg-white border border-slate-200 rounded-md p-4">
        <h2 className="text-sm font-semibold text-slate-900">
          Formules normalisées ISO 7933:2023 &amp; ISO 7726:1998
        </h2>
        <p className="text-xs text-slate-600 mt-1">
          L&apos;indice historique de sudation requise (ISO 7933:1989) a été intégré et raffiné dans le modèle de contrainte thermique prévisible (PHS — ISO 7933:2004 puis ISO 7933:2023). Chaque équation ci-dessous est évaluée en direct avec vos paramètres actuels.
        </p>
      </div>

      {/* Table des équations évaluées */}
      <div className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
        {formulas.map((f, idx) => (
          <div key={idx} className="p-4 grid grid-cols-1 lg:grid-cols-[1fr_240px] gap-3 items-start">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-baseline gap-2">
                <h3 className="text-[13px] font-semibold text-slate-900">
                  {idx + 1}. {f.title}
                </h3>
                <span className="text-[11px] font-mono text-slate-400">· {f.ref}</span>
              </div>
              <div className="font-mono text-xs text-slate-800 bg-slate-50 border border-slate-200/80 rounded px-3 py-2 overflow-x-auto">
                {f.equation}
              </div>
              <p className="text-[11px] text-slate-500">{f.note}</p>
            </div>
            <div className="lg:text-right font-mono tabular-nums text-xs text-blue-700 font-semibold pt-0.5">
              {f.liveValue}
            </div>
          </div>
        ))}
      </div>

      {/* Tableau A.1 et Annexe B côte à côte */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200">
            <h3 className="text-[13px] font-semibold text-slate-900">
              Tableau A.1 — Domaine de validité du modèle PHS
            </h3>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 px-4 font-medium">Paramètre</th>
                <th className="py-2 px-4 font-medium">Plage normative</th>
                <th className="py-2 px-4 font-medium text-right">Valeur actuelle</th>
                <th className="py-2 px-4 font-medium text-right">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {result.validityChecks.map((check) => (
                <tr key={check.id}>
                  <td className="py-2 px-4 font-sans text-slate-700">
                    {check.label} ({check.symbol})
                  </td>
                  <td className="py-2 px-4 text-slate-500">
                    [{check.min} ; {check.max}] {check.unit}
                  </td>
                  <td className="py-2 px-4 text-right font-semibold text-slate-900">
                    {check.value.toFixed(check.id === 'pa' || check.id === 'Icl' ? 2 : 1)}{' '}
                    {check.unit}
                  </td>
                  <td
                    className={`py-2 px-4 text-right font-sans font-medium ${
                      check.valid ? 'text-emerald-700' : 'text-amber-700'
                    }`}
                  >
                    {check.valid ? '● Valide' : '▲ Hors plage'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
          <div className="px-4 py-2.5 border-b border-slate-200">
            <h3 className="text-[13px] font-semibold text-slate-900">
              Annexe B — Critères physiologiques limites (ISO 7933:2023)
            </h3>
          </div>
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2 px-4 font-medium">Critère</th>
                <th className="py-2 px-4 font-medium">Non acclimaté</th>
                <th className="py-2 px-4 font-medium">Acclimaté</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">B.3 — Mouillure maximale (wmax)</td>
                <td className="py-2 px-4 text-slate-700">0,85</td>
                <td className="py-2 px-4 text-slate-700">1,00</td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">B.4 — Sudation maximale (SWmax)</td>
                <td className="py-2 px-4 text-slate-700">400 W/m²</td>
                <td className="py-2 px-4 text-slate-700">500 W/m²</td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">B.5 — Déshydratation max (Dmax)</td>
                <td className="py-2 px-4 text-slate-700" colSpan={2}>
                  5 % masse corporelle (avec eau libre) · 3 % (sans eau)
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">B.6 — Température rectale max</td>
                <td className="py-2 px-4 text-slate-700" colSpan={2}>
                  tre,max = 38,0 °C (protection contre le coup de chaleur)
                </td>
              </tr>
            </tbody>
          </table>
        </section>
      </div>
    </div>
  );
};
