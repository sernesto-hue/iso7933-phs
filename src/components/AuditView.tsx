import React, { useMemo } from 'react';
import {
  computeLegacyNotebookModel,
  PHSParams,
  PHSResult,
} from '../lib/iso7933';

interface AuditViewProps {
  params: PHSParams;
  result: PHSResult;
}

interface AuditFixItem {
  id: number;
  severity: 'critique' | 'normatif' | 'robustesse';
  title: string;
  explanation: string;
  before: string;
  after: string;
}

const AUDIT_FIXES: AuditFixItem[] = [
  {
    id: 1,
    severity: 'critique',
    title: 'Double division par l’émissivité (0,95) dans le calcul de tr (ISO 7726)',
    explanation:
      'Dans votre essai, le coefficient 1,1579×10⁸ correspond déjà à 1,10×10⁸ / 0,95. Le re-diviser par 0,95 surestime le terme convectif de +5,3 % et fausse tr, donc Rad, SWreq et Dlim. La convection naturelle (vent faible) était aussi absente.',
    before:
      'Tr = ((Tg+273)**4 + 1.1579*10**8 / 0.95 / (Diam/100)**0.4 * Va**0.6 * (Tg-Ta))**0.25 - 273',
    after:
      'h_forcee = (1.10e8 * va**0.6) / (0.95 * d_m**0.4)\nh_nat = (0.25e8 / 0.95) * (abs(tg - ta) / d_m)**0.25\ntr = ((tg + 273.15)**4 + max(h_forcee, h_nat) * (tg - ta))**0.25 - 273.15',
  },
  {
    id: 2,
    severity: 'normatif',
    title: 'Exposition complète de l’indice de sudation requise (SWreq, wreq, Ereq)',
    explanation:
      'Votre notebook calculait SWreq et wreq dans la boucle interne mais ne retournait que Tre, Tcr, Tsk et SWtotg. Le programme standardisé exporte désormais SWreq (W/m² et g/h), son pic, wreq, Ereq, Emax, SWp et leurs courbes.',
    before: 'return Tre, Tcr, Tsk, SWtotg, Dlimtcr, Dlimloss, ...',
    after:
      'ResultatsPHS(sw_req=..., sw_req_gh=..., sw_req_max=..., w_req=..., e_req=..., e_max=..., sw_p=..., ...)',
  },
  {
    id: 3,
    severity: 'normatif',
    title: 'Plafonnement de Vaux dans CORia (isolation de la couche d’air)',
    explanation:
      'La formule de CORia utilisait Var non plafonné au lieu de Vaux = min(Var, 3.0), contrairement à CORcl et à l’Annexe E de l’ISO 7933:2023. Pour Var > 3 m/s, le polynôme exponentiel divergeait.',
    before: 'CORia = math.exp((0.047*Var - 0.472)*Var + (0.117*Waux - 0.342)*Waux)',
    after: 'cor_ia = min(1.0, math.exp((0.047*vaux - 0.472)*vaux + (0.117*waux - 0.342)*waux))',
  },
  {
    id: 4,
    severity: 'robustesse',
    title: 'Élimination de la singularité (division par zéro) sur le coefficient radiatif hr',
    explanation:
      'Lorsque Tcl converge vers Tr, l’expression ((Tcl+273)**4 - (Tr+273)**4) / (Tcl - Tr) lève une ZeroDivisionError. La forme factorisée (A² + B²)(A + B) est algébriquement identique, continue et sans singularité.',
    before: 'HR = FclR * auxR * ((Tcl + 273)**4 - (Tr + 273)**4) / (Tcl - Tr)',
    after: 'a_k, b_k = tcl + 273.15, tr + 273.15\nhr = fcl_r * aux_r * (a_k*a_k + b_k*b_k) * (a_k + b_k)',
  },
  {
    id: 5,
    severity: 'robustesse',
    title: 'Borne inférieure nulle pour la vitesse de marche automatique',
    explanation:
      'Pour un métabolisme de repos entre 56 et 58 W/m² (plage valide Tableau A.1), 0.0052 * (Met - 58) devenait négatif. La borne max(0.0, min(..., 0.7)) garantit une vitesse physique non négative.',
    before: 'Walksp = 0.0052 * (Met - 58)\nif Walksp > 0.7: Walksp = 0.7',
    after: 'walksp_eff = max(0.0, min(0.0052 * (met - 58.0), 0.7))',
  },
  {
    id: 6,
    severity: 'robustesse',
    title: 'Remplacement de la sentinelle 999 par None pour les durées limites',
    explanation:
      'La durée d’exposition autorisée va jusqu’à 1440 min, ce qui entrait en collision avec la valeur sentinelle 999 utilisée pour indiquer « limite non atteinte ». L’utilisation de Optional[int] (None) élimine toute ambiguïté.',
    before: 'Dlimtcr = 999; Dlimloss = 999',
    after: 'dlim_tcr: Optional[int] = None; dlim_loss: Optional[int] = None',
  },
  {
    id: 7,
    severity: 'robustesse',
    title: 'Ordre de saisie CLI : vitesse de l’air va demandée avant validation de tr − ta',
    explanation:
      'Dans get_input_parameters(), la vérification de tr − ta lors de la saisie de Tg utilisait une vitesse figée 0.3**0.6 avant même de demander Va. La version corrigée saisit Va avant Tg.',
    before: '# Vérification de Tg avec 0.3**0.6 avant input("vitesse de l\'air")',
    after: 'ta = ...; va = ...; tg = ...  # Validation tr - ta avec le vrai va',
  },
  {
    id: 8,
    severity: 'normatif',
    title: 'Valeur par défaut cohérente de la fraction réfléchissante Ap (0,0)',
    explanation:
      'Sans vêtement aluminisé spécifique, la fraction réfléchissante Ap vaut 0 (et non 0,54). Le CLI utilise désormais Ap = 0,0 par défaut tout en conservant le réglage libre de Ap et Fr.',
    before: 'Ap = 0.54  # valeur par défaut en cas de saisie vide',
    after: 'ap = _saisir_flottant("Fraction vêtement réfléchissant (Ap)", 0.0, 0.0, 1.0)',
  },
];

export const AuditView: React.FC<AuditViewProps> = ({ params, result }) => {
  const legacy = useMemo(() => computeLegacyNotebookModel(params), [params]);

  const rows = [
    {
      label: 'Température moyenne de rayonnement (tr)',
      unit: '°C',
      legacyVal: legacy.Tr,
      stdVal: result.Tr,
      decimals: 2,
    },
    {
      label: 'Sudation requise finale (SWreq)',
      unit: 'W/m²',
      legacyVal: legacy.SWreq,
      stdVal: result.SWreq,
      decimals: 1,
    },
    {
      label: 'Sudation prévisible finale (SWp)',
      unit: 'W/m²',
      legacyVal: legacy.SWp,
      stdVal: result.SWp,
      decimals: 1,
    },
    {
      label: 'Température rectale finale (tre)',
      unit: '°C',
      legacyVal: legacy.Tre,
      stdVal: result.Tre,
      decimals: 2,
    },
    {
      label: 'Température centrale finale (tcr)',
      unit: '°C',
      legacyVal: legacy.Tcr,
      stdVal: result.Tcr,
      decimals: 2,
    },
    {
      label: 'Température cutanée finale (tsk)',
      unit: '°C',
      legacyVal: legacy.Tsk,
      stdVal: result.Tsk,
      decimals: 2,
    },
    {
      label: 'Perte hydrique cumulée (Dtot)',
      unit: 'g',
      legacyVal: legacy.SWtotg,
      stdVal: result.SWtotg,
      decimals: 0,
    },
  ];

  const formatDlim = (v: number | null) => (v === null ? 'Non atteinte' : `${v} min`);

  return (
    <div className="space-y-5">
      {/* Tableau comparatif en direct */}
      <section className="bg-white border border-slate-200 rounded-md overflow-hidden">
        <div className="px-4 py-3 border-b border-slate-200">
          <h2 className="text-sm font-semibold text-slate-900">
            Comparaison numérique : votre essai vs ISO 7933:2023 standardisé
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Calculé en direct sur les paramètres actuels de la barre latérale (votre essai d&apos;origine est préchargé par défaut).
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
              <tr>
                <th className="py-2.5 px-4 font-medium">Grandeur calculée</th>
                <th className="py-2.5 px-4 font-medium text-right">Notebook initial</th>
                <th className="py-2.5 px-4 font-medium text-right">Programme normalisé</th>
                <th className="py-2.5 px-4 font-medium text-right">Écart (Δ)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {rows.map((r) => {
                const delta = r.stdVal - r.legacyVal;
                const significant = Math.abs(delta) >= Math.pow(10, -r.decimals);
                return (
                  <tr key={r.label}>
                    <td className="py-2 px-4 font-sans text-slate-700">{r.label}</td>
                    <td className="py-2 px-4 text-right text-slate-600">
                      {r.legacyVal.toFixed(r.decimals)} {r.unit}
                    </td>
                    <td className="py-2 px-4 text-right font-semibold text-slate-900">
                      {r.stdVal.toFixed(r.decimals)} {r.unit}
                    </td>
                    <td
                      className={`py-2 px-4 text-right ${
                        significant ? 'text-blue-700 font-medium' : 'text-slate-400'
                      }`}
                    >
                      {delta >= 0 ? '+' : ''}
                      {delta.toFixed(r.decimals)} {r.unit}
                    </td>
                  </tr>
                );
              })}
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">
                  Durée limite perte hydrique (Dlim,loss)
                </td>
                <td className="py-2 px-4 text-right text-slate-600">
                  {formatDlim(legacy.Dlimloss)}
                </td>
                <td className="py-2 px-4 text-right font-semibold text-slate-900">
                  {formatDlim(result.Dlimloss)}
                </td>
                <td className="py-2 px-4 text-right text-blue-700 font-medium">
                  {legacy.Dlimloss !== null && result.Dlimloss !== null
                    ? `${result.Dlimloss - legacy.Dlimloss >= 0 ? '+' : ''}${result.Dlimloss - legacy.Dlimloss} min`
                    : '—'}
                </td>
              </tr>
              <tr>
                <td className="py-2 px-4 font-sans text-slate-700">
                  Durée limite température rectale (Dlim,tre)
                </td>
                <td className="py-2 px-4 text-right text-slate-600">
                  {formatDlim(legacy.Dlimtcr)}
                </td>
                <td className="py-2 px-4 text-right font-semibold text-slate-900">
                  {formatDlim(result.Dlimtcr)}
                </td>
                <td className="py-2 px-4 text-right text-blue-700 font-medium">
                  {legacy.Dlimtcr !== null && result.Dlimtcr !== null
                    ? `${result.Dlimtcr - legacy.Dlimtcr >= 0 ? '+' : ''}${result.Dlimtcr - legacy.Dlimtcr} min`
                    : '—'}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Liste détaillée des 8 corrections */}
      <section className="bg-white border border-slate-200 rounded-md divide-y divide-slate-200">
        <div className="px-4 py-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Points vérifiés et corrigés par rapport à votre essai (8 améliorations)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            La structure globale de votre boucle PHS (constantes d&apos;inertie, équations de Tskeq, bilan évaporatif et intégration de tre) était déjà très proche de l&apos;Annexe E de l&apos;ISO 7933:2023. Voici les corrections apportées.
          </p>
        </div>

        {AUDIT_FIXES.map((fix) => {
          const sev =
            fix.severity === 'critique'
              ? { glyph: '✖', label: 'Correction formule', tone: 'text-red-700' }
              : fix.severity === 'normatif'
                ? { glyph: '▲', label: 'Conformité ISO', tone: 'text-amber-700' }
                : { glyph: '●', label: 'Robustesse Python', tone: 'text-blue-700' };

          return (
            <div key={fix.id} className="p-4 space-y-2.5">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-[13px] font-semibold text-slate-900">
                  {fix.id}. {fix.title}
                </h4>
                <span className={`text-[11px] font-medium ${sev.tone}`}>
                  {sev.glyph} {sev.label}
                </span>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed">{fix.explanation}</p>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-2.5 text-[11.5px] font-mono">
                <div className="bg-slate-50 border border-slate-200 rounded p-2.5 overflow-x-auto">
                  <div className="text-[10px] font-sans font-semibold text-slate-400 mb-1">
                    Avant (notebook joint)
                  </div>
                  <pre className="text-slate-600 whitespace-pre-wrap break-all">{fix.before}</pre>
                </div>
                <div className="bg-slate-900 border border-slate-800 rounded p-2.5 overflow-x-auto">
                  <div className="text-[10px] font-sans font-semibold text-blue-300 mb-1">
                    Après (programme Python normalisé)
                  </div>
                  <pre className="text-slate-100 whitespace-pre-wrap break-all">{fix.after}</pre>
                </div>
              </div>
            </div>
          );
        })}
      </section>
    </div>
  );
};
