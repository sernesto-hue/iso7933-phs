export type PostureCode = 1 | 2 | 3; // 1: Debout, 2: Assis, 3: Accroupi

export interface PHSParams {
  // Sujet
  Weight: number; // kg [40..120]
  Height: number; // m [1.5..2.0]
  Posture: PostureCode; // 1=Debout, 2=Assis, 3=Accroupi
  Accl: 0 | 1; // 0=Non acclimaté, 1=Acclimaté
  Drink: 0 | 1; // 0=Sans boisson, 1=Accès libre boisson
  Duration: number; // min [1..1440]

  // Environnement
  Ta: number; // °C [15..50]
  Tg: number; // °C [15..120]
  Diam: number; // cm [5..30]
  Va: number; // m/s [0..3]
  RH: number; // % [0..100]

  // Activité & Habillement
  M: number; // W (métabolisme global)
  Work: number; // W (travail mécanique externe, défaut 0)
  Icl: number; // clo [0.1..1.0]
  Ap: number; // fraction couverte par vêtement réfléchissant [0..1]
  Fr: number; // facteur d'émissivité/réflexion du vêtement réfléchissant [0.05..1.0]
  Ecl: number; // émissivité de la surface vêtue [0.1..1.0]

  // Déplacement
  Walksp: number; // m/s (0 = stationnaire / calculé automatiquement)
  defdir: 0 | 1; // 0=omnidirectionnel, 1=unidirectionnel
  THETA: number; // degrés [0..180]
}

export interface ValidityCheckItem {
  id: string;
  symbol: string;
  label: string;
  value: number;
  unit: string;
  min: number;
  max: number;
  valid: boolean;
}

export interface TimeSeriesPoint {
  time: number; // min
  Tre: number; // °C
  Tcr: number; // °C
  Tsk: number; // °C
  Tcl: number; // °C
  SWreq: number; // W/m²
  SWreqGh: number; // g/h
  SWp: number; // W/m²
  SWpGh: number; // g/h
  Ereq: number; // W/m²
  Emax: number; // W/m²
  Ep: number; // W/m²
  wreq: number; // sans unité
  wp: number; // sans unité
  Eveff: number; // efficacité évaporative
  Conv: number; // W/m²
  Rad: number; // W/m²
  Cres: number; // W/m²
  Eres: number; // W/m²
  dStorage: number; // W/m²
  SWtotg: number; // g (perte hydrique cumulée)
}

export interface PHSResult {
  // Paramètres dérivés
  Adu: number; // m²
  Tr: number; // °C
  TrConvRegime: 'forced' | 'natural';
  Pa: number; // kPa
  Met: number; // W/m²
  WorkWm2: number; // W/m²
  Ardu: number;
  Var: number; // m/s
  WalkspEff: number; // m/s
  fcl: number;
  Iclst: number;
  Itotst: number;
  CORcl: number;
  CORia: number;
  CORtot: number;
  CORe: number;
  Itotdyn: number;
  Iadyn: number;
  Icldyn: number;
  imdyn: number;
  Rtdyn: number;
  FclR: number;

  // Critères physiologiques (ISO 7933:2023 Annexe B)
  SWmax: number; // W/m²
  SWmaxGh: number; // g/h
  wmax: number;
  Dmax: number; // g
  treMax: number; // °C (38.0)

  // Résultats finaux (à t = Duration)
  Tre: number;
  Tcr: number;
  Tsk: number;
  Tcl: number;
  SWreq: number; // W/m² (indice de sudation requise final)
  SWreqGh: number; // g/h
  SWreqMax: number; // W/m² (pic sur la durée)
  SWp: number; // W/m²
  SWpGh: number; // g/h
  Ereq: number; // W/m²
  Emax: number; // W/m²
  Ep: number; // W/m²
  wreq: number;
  wp: number;
  Eveff: number;
  Conv: number;
  Rad: number;
  Cres: number;
  Eres: number;
  dStorage: number;
  SWtotg: number; // g

  // Durées limites d'exposition (null si non atteinte sur Duration)
  Dlimtcr: number | null;
  Dlimloss: number | null;
  DlimMin: number | null;
  limitingFactor: 'none' | 'tre' | 'loss' | 'both';

  // Contrôles de validité (Tableau A.1)
  validityChecks: ValidityCheckItem[];
  allValid: boolean;

  // Séries temporelles minute par minute
  series: TimeSeriesPoint[];
}

export interface LegacyComparisonResult {
  Tr: number;
  Tre: number;
  Tcr: number;
  Tsk: number;
  SWtotg: number;
  SWreq: number;
  SWp: number;
  Dlimtcr: number | null;
  Dlimloss: number | null;
  CORia: number;
}

export interface ScenarioPreset {
  id: string;
  name: string;
  shortLabel: string;
  description: string;
  params: PHSParams;
}

export const DEFAULT_PARAMS: PHSParams = {
  Weight: 75,
  Height: 1.8,
  Posture: 2, // Assis (exactement l'essai exécuté dans le notebook joint)
  Accl: 1,
  Drink: 1,
  Duration: 480,
  Ta: 35,
  Tg: 50,
  Diam: 15,
  Va: 1.0,
  RH: 30,
  M: 250,
  Work: 0,
  Icl: 1.0,
  Ap: 0.2,
  Fr: 0.85,
  Ecl: 0.97,
  Walksp: 0,
  defdir: 0,
  THETA: 0,
};

export const SCENARIO_PRESETS: ScenarioPreset[] = [
  {
    id: 'notebook',
    name: 'Essai du notebook joint',
    shortLabel: 'Essai notebook',
    description: 'Paramètres exacts de votre essai (Ta=35 °C, Tg=50 °C, Va=1 m/s, M=250 W, Icl=1 clo).',
    params: { ...DEFAULT_PARAMS },
  },
  {
    id: 'foundry',
    name: 'Fonderie — rayonnement élevé',
    shortLabel: 'Fonderie',
    description: 'Poste debout près d’un four avec tablier aluminisé réfléchissant (Ap=0,4, Fr=0,18).',
    params: {
      Weight: 78,
      Height: 1.78,
      Posture: 1,
      Accl: 1,
      Drink: 1,
      Duration: 240,
      Ta: 38,
      Tg: 64,
      Diam: 15,
      Va: 0.5,
      RH: 25,
      M: 340,
      Work: 0,
      Icl: 0.8,
      Ap: 0.4,
      Fr: 0.18,
      Ecl: 0.97,
      Walksp: 0,
      defdir: 0,
      THETA: 0,
    },
  },
  {
    id: 'humid_site',
    name: 'Chantier chaud et humide',
    shortLabel: 'Chaud humide',
    description: 'Sujet non acclimaté en milieu humide (Ta=34 °C, HR=68 %, M=320 W, sans vêtement réfléchissant).',
    params: {
      Weight: 75,
      Height: 1.76,
      Posture: 1,
      Accl: 0,
      Drink: 1,
      Duration: 360,
      Ta: 34,
      Tg: 42,
      Diam: 15,
      Va: 0.4,
      RH: 68,
      M: 320,
      Work: 0,
      Icl: 0.5,
      Ap: 0,
      Fr: 0.42,
      Ecl: 0.97,
      Walksp: 0.6,
      defdir: 0,
      THETA: 0,
    },
  },
  {
    id: 'warehouse',
    name: 'Atelier logistique sans accès boisson',
    shortLabel: 'Sans boisson',
    description: 'Exposition continue 8 h sans accès libre à l’eau (critère B.5 à 3 % de la masse corporelle).',
    params: {
      Weight: 70,
      Height: 1.75,
      Posture: 1,
      Accl: 1,
      Drink: 0,
      Duration: 480,
      Ta: 33,
      Tg: 38,
      Diam: 15,
      Va: 0.3,
      RH: 45,
      M: 290,
      Work: 0,
      Icl: 0.6,
      Ap: 0,
      Fr: 0.42,
      Ecl: 0.97,
      Walksp: 0.8,
      defdir: 0,
      THETA: 0,
    },
  },
];

/**
 * Calcul normalisé de la température moyenne de rayonnement (ISO 7726:1998)
 * Prend en compte la convection forcée et la convection naturelle,
 * sans la double division par l'émissivité (0.95).
 */
export function computeMeanRadiantTempISO7726(
  Ta: number,
  Tg: number,
  Va: number,
  DiamCm: number,
  emissivityGlobe = 0.95
): { Tr: number; regime: 'forced' | 'natural' } {
  const D = Math.max(DiamCm / 100, 0.01); // mètres
  const dT = Tg - Ta;

  // ISO 7726 :
  // Convection forcée : h_cg / (sigma * eps_g) = (1.10e8 * Va^0.6) / (eps_g * D^0.4)
  // Convection naturelle : h_cg / (sigma * eps_g) = (0.25e8 / eps_g) * (|Tg - Ta| / D)^0.25
  const forcedCoeff = (1.1e8 * Math.pow(Math.max(Va, 0), 0.6)) / (emissivityGlobe * Math.pow(D, 0.4));
  const naturalCoeff = (0.25e8 / emissivityGlobe) * Math.pow(Math.abs(dT) / D, 0.25);

  const regime: 'forced' | 'natural' = forcedCoeff >= naturalCoeff ? 'forced' : 'natural';
  const convTerm = Math.max(forcedCoeff, naturalCoeff) * dT;

  const inside = Math.pow(Tg + 273.15, 4) + convTerm;
  const Tr = Math.pow(Math.max(inside, 1), 0.25) - 273.15;
  return { Tr, regime };
}

/**
 * Conversion W/m² -> g/h selon ISO 7933 (2.67 g·h⁻¹ par W·m⁻² pour Adu = 1.8 m²)
 */
export function wm2ToGramsPerHour(rateWm2: number, Adu: number): number {
  return (rateWm2 * 2.67 * Adu) / 1.8;
}

/**
 * Exécute le modèle complet ISO 7933:2023 (PHS & Indice de sudation requise SWreq)
 */
export function computeISO7933(params: PHSParams): PHSResult {
  const ConstTeq = Math.exp(-1 / 10);
  const ConstTsk = Math.exp(-1 / 3);
  const ConstSW = Math.exp(-1 / 10);

  const Weight = Math.max(params.Weight, 20);
  const Height = Math.max(params.Height, 1.0);
  const Duration = Math.max(1, Math.min(1440, Math.round(params.Duration)));
  const { Ta, Tg, Diam, Va, RH, Icl, Ap, Fr, Ecl, Posture, Accl, Drink, defdir, THETA } = params;

  // Surface corporelle de DuBois (m²)
  const Adu = 0.202 * Math.pow(Weight, 0.425) * Math.pow(Height, 0.725);
  // Capacité calorifique surfacique (J·m⁻²·K⁻¹) -> aux/60 en W·min·m⁻²·K⁻¹ (ISO 7933:2023)
  const aux = (3490 * Weight) / Adu;

  // Critères physiologiques ISO 7933:2023 Annexe B
  const SWmax = Accl === 1 ? 500 : 400; // W/m² (B.4)
  const SWmaxGh = wm2ToGramsPerHour(SWmax, Adu);
  const wmax = Accl === 1 ? 1.0 : 0.85; // B.3
  const Dmax = (Drink === 1 ? 0.05 : 0.03) * Weight * 1000; // g (B.5)
  const treMax = 38.0; // °C (B.6)

  // Température moyenne de rayonnement (ISO 7726)
  const { Tr, regime: TrConvRegime } = computeMeanRadiantTempISO7726(Ta, Tg, Va, Diam, 0.95);

  // Pression partielle de vapeur d'eau (kPa) — formule de Tetens (ISO 7933)
  const Pa = 0.6105 * Math.exp((17.27 * Ta) / (Ta + 237.3)) * (RH / 100);

  // Métabolisme et travail mécanique spécifique (W/m²)
  const Met = params.M / Adu;
  const WorkWm2 = (params.Work || 0) / Adu;
  const imst = 0.38;

  // Fraction de surface effective de rayonnement (posture)
  const Ardu = Posture === 1 ? 0.77 : Posture === 2 ? 0.7 : 0.67;

  // Influence vestimentaire statique
  const Iclst = Icl * 0.155; // m²·K/W
  const fcl = 1 + 0.3 * Icl;
  const Iast = 0.111; // m²·K/W
  const Itotst = Iclst + Iast / fcl;

  // Vitesses relatives (vent + marche) — borne inférieure 0 pour Met < 58 W/m²
  let WalkspEff: number;
  let Var: number;
  if (params.Walksp > 0) {
    WalkspEff = params.Walksp;
    if (defdir === 1) {
      Var = Math.abs(Va - WalkspEff * Math.cos((Math.PI * THETA) / 180));
    } else {
      Var = Math.max(Va, WalkspEff);
    }
  } else {
    WalkspEff = Math.max(0, Math.min(0.0052 * (Met - 58), 0.7));
    Var = Va;
  }

  // Isolation vestimentaire dynamique (ISO 7933 — utilisation de Vaux plafonné à 3 m/s)
  const Vaux = Math.min(Var, 3.0);
  const Waux = Math.min(WalkspEff, 1.5);

  const CORcl = Math.min(
    1.0,
    1.044 * Math.exp((0.066 * Vaux - 0.398) * Vaux + (0.094 * Waux - 0.378) * Waux)
  );
  const CORia = Math.min(
    1.0,
    Math.exp((0.047 * Vaux - 0.472) * Vaux + (0.117 * Waux - 0.342) * Waux)
  );

  const CORtot = Icl <= 0.6 ? ((0.6 - Icl) * CORia + Icl * CORcl) / 0.6 : CORcl;

  const Itotdyn = Itotst * CORtot;
  const Iadyn = CORia * Iast;
  const Icldyn = Math.max(Itotdyn - Iadyn / fcl, 0.0001);

  // Résistance évaporative dynamique
  const CORe = (2.6 * CORtot - 6.5) * CORtot + 4.9;
  const imdyn = Math.min(imst * CORe, 0.9);
  const Rtdyn = Itotdyn / imdyn / 16.7;

  // Coefficient de rayonnement effectif des vêtements réfléchissants
  const FclR = (1 - Ap) * Ecl + Ap * Fr;
  const auxR = 5.67e-8 * Ardu;

  // Coefficient de convection forcée minimale Z
  const Z = Var > 1 ? 8.7 * Math.pow(Var, 0.6) : 3.5 + 5.2 * Var;

  // Échanges respiratoires (constants sur l'exposition à environnement constant)
  const Texp = 28.56 + 0.115 * Ta + 0.641 * Pa;
  const Cres = 0.001516 * Met * (Texp - Ta);
  const Eres = 0.00127 * Met * (59.34 + 0.53 * Ta - 11.63 * Pa);

  // Contrôles de validité (Tableau A.1 ISO 7933:2023)
  const trTaDiff = Tr - Ta;
  const validityChecks: ValidityCheckItem[] = [
    {
      id: 'ta',
      symbol: 'ta',
      label: "Température de l'air",
      value: Ta,
      unit: '°C',
      min: 15,
      max: 50,
      valid: Ta >= 15 && Ta <= 50,
    },
    {
      id: 'pa',
      symbol: 'pa',
      label: 'Pression de vapeur',
      value: Pa,
      unit: 'kPa',
      min: 0.5,
      max: 4.5,
      valid: Pa >= 0.5 && Pa <= 4.5,
    },
    {
      id: 'tr_ta',
      symbol: 'tr − ta',
      label: 'Écart radiatif',
      value: trTaDiff,
      unit: '°C',
      min: 0,
      max: 60,
      valid: trTaDiff >= 0 && trTaDiff <= 60,
    },
    {
      id: 'va',
      symbol: 'va',
      label: "Vitesse de l'air",
      value: Va,
      unit: 'm/s',
      min: 0,
      max: 3.0,
      valid: Va >= 0 && Va <= 3.0,
    },
    {
      id: 'M',
      symbol: 'M',
      label: 'Métabolisme spécifique',
      value: Met,
      unit: 'W/m²',
      min: 56,
      max: 250,
      valid: Met >= 56 && Met <= 250,
    },
    {
      id: 'Icl',
      symbol: 'Icl',
      label: 'Isolation vestimentaire',
      value: Icl,
      unit: 'clo',
      min: 0.1,
      max: 1.0,
      valid: Icl >= 0.1 && Icl <= 1.0,
    },
  ];

  // Initialisation de la simulation minute par minute
  let Tre = 36.8;
  let Tcr = 36.8;
  let Tsk = 34.1;
  let Tcreq = 36.8;
  let TskTcrwg = 0.3;
  let SWp = 0;
  let SWtot = 0;
  let SWtotg = 0;
  let Dlimtcr: number | null = null;
  let Dlimloss: number | null = null;
  let SWreqMax = 0;

  let lastPoint: TimeSeriesPoint | null = null;
  const series: TimeSeriesPoint[] = [];

  for (let Time = 1; Time <= Duration; Time++) {
    const Tre0 = Tre;
    const Tcr0 = Tcr;
    const Tsk0 = Tsk;
    const Tcreq0 = Tcreq;
    const TskTcrwg0 = TskTcrwg;

    // Température centrale d'équilibre liée au métabolisme
    const Tcreqm = 0.0036 * Met + 36.6;
    Tcreq = Tcreq0 * ConstTeq + Tcreqm * (1 - ConstTeq);

    // Stockage thermique associé à l'augmentation de Tcreq
    const dStoreq = (aux / 60) * (Tcreq - Tcreq0) * (1 - TskTcrwg0);

    // Prédiction de la température cutanée d'équilibre
    const Tskeqcl =
      12.165 +
      0.02017 * Ta +
      0.04361 * Tr +
      0.19354 * Pa -
      0.25315 * Va +
      0.005346 * Met +
      0.51274 * Tre;
    const Tskeqnu =
      7.191 + 0.064 * Ta + 0.061 * Tr + 0.198 * Pa - 0.348 * Va + 0.616 * Tre;

    let Tskeq: number;
    if (Icl >= 0.6) {
      Tskeq = Tskeqcl;
    } else if (Icl <= 0.2) {
      Tskeq = Tskeqnu;
    } else {
      Tskeq = Tskeqnu + 2.5 * (Tskeqcl - Tskeqnu) * (Icl - 0.2);
    }

    Tsk = Time === 1 ? Tskeq : Tsk0 * ConstTsk + Tskeq * (1 - ConstTsk);

    // Pression de vapeur saturante à la peau (kPa)
    const Psk = 0.6105 * Math.exp((17.27 * Tsk) / (Tsk + 237.3));

    // Résolution itérative de Tcl (forme factorisée sans singularité si Tcl == Tr)
    let Tcl = Tr + 0.1;
    let Hcdyn = Z;
    let HR = 0;

    for (let iter = 0; iter < 200; iter++) {
      const Hcnat = 2.38 * Math.pow(Math.abs(Tcl - Ta), 0.25);
      Hcdyn = Math.max(Z, Hcnat);

      const A = Tcl + 273.15;
      const B = Tr + 273.15;
      // (A^4 - B^4) / (A - B) = (A^2 + B^2)(A + B) -> aucune division par zéro
      HR = FclR * auxR * (A * A + B * B) * (A + B);

      const Tcl1 =
        (fcl * (Hcdyn * Ta + HR * Tr) + Tsk / Icldyn) /
        (fcl * (Hcdyn + HR) + 1 / Icldyn);

      if (Math.abs(Tcl - Tcl1) <= 0.001) {
        Tcl = Tcl1;
        break;
      }
      Tcl = (Tcl + Tcl1) / 2;
    }

    // Échanges thermiques (W/m²)
    const Conv = fcl * Hcdyn * (Tcl - Ta);
    const Rad = fcl * HR * (Tcl - Tr);
    let Emax = (Psk - Pa) / Rtdyn;
    let Ereq = Met - dStoreq - WorkWm2 - Cres - Eres - Conv - Rad;

    // Indice de sudation requise (SWreq) & mouillure requise (wreq)
    let wreq = 0;
    let Eveff = 1.0;
    let SWreq = 0;

    if (Emax <= 0) {
      Emax = 0;
      wreq = Ereq > 0 ? 1.7 : 0;
    } else {
      wreq = Ereq / Emax;
    }

    if (Ereq <= 0) {
      Ereq = 0;
      wreq = 0;
      Eveff = 1.0;
      SWreq = 0;
    } else if (Emax <= 0) {
      Eveff = 0;
      SWreq = SWmax;
    } else if (wreq >= 1.7) {
      wreq = 1.7;
      Eveff = Math.pow(2 - wreq, 2) / 2;
      SWreq = SWmax;
    } else {
      Eveff = wreq > 1 ? Math.pow(2 - wreq, 2) / 2 : 1 - (wreq * wreq) / 2;
      SWreq = Math.min(Ereq / Eveff, SWmax);
    }

    if (SWreq > SWreqMax) {
      SWreqMax = SWreq;
    }

    // Débit sudoral prévisible par moyenne exponentielle
    SWp = SWp * ConstSW + SWreq * (1 - ConstSW);

    let wp = 0;
    let Ep = 0;
    if (SWp <= 0) {
      SWp = 0;
      Ep = 0;
      wp = 0;
    } else {
      const k = Emax / SWp;
      wp = k >= 0.5 ? -k + Math.sqrt(k * k + 2) : 1.0;
      if (wp > wmax) {
        wp = wmax;
      }
      Ep = wp * Emax;
    }

    // Stockage thermique net
    const dStorage = Ereq - Ep + dStoreq;

    // Résolution itérative de la température centrale Tcr
    let Tcr1 = Tcr0;
    for (let iter = 0; iter < 200; iter++) {
      TskTcrwg = Math.max(0.1, Math.min(0.3, 0.3 - 0.09 * (Tcr1 - 36.8)));
      Tcr =
        dStorage / (aux / 60) + (Tsk0 * TskTcrwg0) / 2 - (Tsk * TskTcrwg) / 2;
      Tcr = (Tcr + Tcr0 * (1 - TskTcrwg0 / 2)) / (1 - TskTcrwg / 2);

      if (Math.abs(Tcr - Tcr1) <= 0.001) {
        break;
      }
      Tcr1 = (Tcr1 + Tcr) / 2;
    }

    // Prédiction de la température rectale Tre
    Tre = Tre0 + (2 * Tcr - 1.962 * Tre0 - 1.31) / 9;

    // Perte hydrique totale cumulée (g)
    SWtot = SWtot + SWp + Eres;
    SWtotg = (SWtot * 2.67 * Adu) / 1.8 / 60;

    // Critères de durée limite d'exposition
    if (Dlimtcr === null && Tre >= treMax) {
      Dlimtcr = Time;
    }
    if (Dlimloss === null && SWtotg >= Dmax) {
      Dlimloss = Time;
    }

    const pt: TimeSeriesPoint = {
      time: Time,
      Tre,
      Tcr,
      Tsk,
      Tcl,
      SWreq,
      SWreqGh: wm2ToGramsPerHour(SWreq, Adu),
      SWp,
      SWpGh: wm2ToGramsPerHour(SWp, Adu),
      Ereq,
      Emax,
      Ep,
      wreq,
      wp,
      Eveff,
      Conv,
      Rad,
      Cres,
      Eres,
      dStorage,
      SWtotg,
    };

    series.push(pt);
    lastPoint = pt;
  }

  let DlimMin: number | null = null;
  let limitingFactor: 'none' | 'tre' | 'loss' | 'both' = 'none';

  if (Dlimtcr !== null && Dlimloss !== null) {
    DlimMin = Math.min(Dlimtcr, Dlimloss);
    limitingFactor =
      Dlimtcr === Dlimloss ? 'both' : Dlimtcr < Dlimloss ? 'tre' : 'loss';
  } else if (Dlimtcr !== null) {
    DlimMin = Dlimtcr;
    limitingFactor = 'tre';
  } else if (Dlimloss !== null) {
    DlimMin = Dlimloss;
    limitingFactor = 'loss';
  }

  const finalPt = lastPoint!;

  return {
    Adu,
    Tr,
    TrConvRegime,
    Pa,
    Met,
    WorkWm2,
    Ardu,
    Var,
    WalkspEff,
    fcl,
    Iclst,
    Itotst,
    CORcl,
    CORia,
    CORtot,
    CORe,
    Itotdyn,
    Iadyn,
    Icldyn,
    imdyn,
    Rtdyn,
    FclR,
    SWmax,
    SWmaxGh,
    wmax,
    Dmax,
    treMax,
    Tre: finalPt.Tre,
    Tcr: finalPt.Tcr,
    Tsk: finalPt.Tsk,
    Tcl: finalPt.Tcl,
    SWreq: finalPt.SWreq,
    SWreqGh: finalPt.SWreqGh,
    SWreqMax,
    SWp: finalPt.SWp,
    SWpGh: finalPt.SWpGh,
    Ereq: finalPt.Ereq,
    Emax: finalPt.Emax,
    Ep: finalPt.Ep,
    wreq: finalPt.wreq,
    wp: finalPt.wp,
    Eveff: finalPt.Eveff,
    Conv: finalPt.Conv,
    Rad: finalPt.Rad,
    Cres: finalPt.Cres,
    Eres: finalPt.Eres,
    dStorage: finalPt.dStorage,
    SWtotg: finalPt.SWtotg,
    Dlimtcr,
    Dlimloss,
    DlimMin,
    limitingFactor,
    validityChecks,
    allValid: validityChecks.every((v) => v.valid),
    series,
  };
}

/**
 * Reproduit exactement les formules du notebook joint (sudation_last_fcbee174.ipynb)
 * afin de quantifier l'écart numérique dans l'onglet d'audit normatif.
 */
export function computeLegacyNotebookModel(params: PHSParams): LegacyComparisonResult {
  const ConstTeq = Math.exp(-1 / 10);
  const ConstTsk = Math.exp(-1 / 3);
  const ConstSW = Math.exp(-1 / 10);

  const Weight = params.Weight;
  const Height = params.Height;
  const Duration = Math.max(1, Math.min(1440, Math.round(params.Duration)));
  const { Ta, Tg, Diam, Va, RH, Icl, Ap, Fr, Ecl, Posture, Accl, Drink, defdir, THETA } = params;

  const Adu = 0.202 * Math.pow(Weight, 0.425) * Math.pow(Height, 0.725);
  const aux = (3490 * Weight) / Adu;
  const SWmax = Accl === 1 ? 500 : 400;
  const wmax = Accl === 1 ? 1.0 : 0.85;
  const Dmax = (Drink === 1 ? 0.05 : 0.03) * Weight * 1000;
  const treMax = 38.0;

  // Formule exacte du notebook (double division par 0.95 et 273 au lieu de 273.15)
  const insideTr =
    Math.pow(Tg + 273, 4) +
    ((1.1579e8 / 0.95) / Math.pow(Diam / 100, 0.4)) * Math.pow(Math.max(Va, 0), 0.6) * (Tg - Ta);
  const Tr = Math.pow(Math.max(insideTr, 1), 0.25) - 273;

  const Pa = 0.6105 * Math.exp((17.27 * Ta) / (Ta + 237.3)) * (RH / 100);
  const Met = params.M / Adu;
  const imst = 0.38;
  const Ardu = Posture === 1 ? 0.77 : Posture === 2 ? 0.7 : 0.67;

  const Iclst = Icl * 0.155;
  const fcl = 1 + 0.3 * Icl;
  const Iast = 0.111;
  const Itotst = Iclst + Iast / fcl;

  let Walksp = params.Walksp;
  let Var: number;
  if (Walksp > 0) {
    if (defdir === 1) {
      Var = Math.abs(Va - Walksp * Math.cos((3.14159 * THETA) / 180));
    } else {
      Var = Va < Walksp ? Walksp : Va;
    }
  } else {
    Walksp = 0.0052 * (Met - 58);
    if (Walksp > 0.7) Walksp = 0.7;
    Var = Va;
  }

  const Vaux = Math.min(Var, 3);
  const Waux = Math.min(Walksp, 1.5);
  const CORcl = Math.min(
    1,
    1.044 * Math.exp((0.066 * Vaux - 0.398) * Vaux + (0.094 * Waux - 0.378) * Waux)
  );
  // Bug original : Var au lieu de Vaux
  const CORia = Math.min(
    1,
    Math.exp((0.047 * Var - 0.472) * Var + (0.117 * Waux - 0.342) * Waux)
  );
  const CORtot = Icl <= 0.6 ? ((0.6 - Icl) * CORia + Icl * CORcl) / 0.6 : CORcl;

  const Itotdyn = Itotst * CORtot;
  const Iadyn = CORia * Iast;
  const Icldyn = Math.max(Itotdyn - Iadyn / fcl, 0.0001);
  const CORe = (2.6 * CORtot - 6.5) * CORtot + 4.9;
  const imdyn = Math.min(imst * CORe, 0.9);
  const Rtdyn = Itotdyn / imdyn / 16.7;

  let Tre = 36.8;
  let Tcr = 36.8;
  let Tsk = 34.1;
  let Tcreq = 36.8;
  let TskTcrwg = 0.3;
  let SWp = 0;
  let SWtot = 0;
  let SWtotg = 0;
  let SWreq = 0;
  let Dlimtcr: number | null = null;
  let Dlimloss: number | null = null;

  const Z = Var > 1 ? 8.7 * Math.pow(Var, 0.6) : 3.5 + 5.2 * Var;
  const auxR = 0.0000000567 * Ardu;
  const FclR = (1 - Ap) * Ecl + Ap * Fr;

  for (let Time = 1; Time <= Duration; Time++) {
    const Tre0 = Tre;
    const Tcr0 = Tcr;
    const Tsk0 = Tsk;
    const Tcreq0 = Tcreq;
    const TskTcrwg0 = TskTcrwg;

    const Tcreqm = 0.0036 * Met + 36.6;
    Tcreq = Tcreq0 * ConstTeq + Tcreqm * (1 - ConstTeq);
    const dStoreq = (aux / 60) * (Tcreq - Tcreq0) * (1 - TskTcrwg0);

    const Tskeqcl =
      12.165 +
      0.02017 * Ta +
      0.04361 * Tr +
      0.19354 * Pa -
      0.25315 * Va +
      0.005346 * Met +
      0.51274 * Tre;
    const Tskeqnu =
      7.191 + 0.064 * Ta + 0.061 * Tr + 0.198 * Pa - 0.348 * Va + 0.616 * Tre;

    const Tskeq =
      Icl >= 0.6
        ? Tskeqcl
        : Icl <= 0.2
          ? Tskeqnu
          : Tskeqnu + 2.5 * (Tskeqcl - Tskeqnu) * (Icl - 0.2);

    Tsk = Time === 1 ? Tskeq : Tsk0 * ConstTsk + Tskeq * (1 - ConstTsk);
    const Psk = 0.6105 * Math.exp((17.27 * Tsk) / (Tsk + 237.3));

    let Tcl = Tr + 0.1;
    let Hcdyn = Z;
    let HR = 0;
    for (let iter = 0; iter < 200; iter++) {
      Hcdyn = Math.max(Z, 2.38 * Math.pow(Math.abs(Tcl - Ta), 0.25));
      const A = Tcl + 273;
      const B = Tr + 273;
      HR = FclR * auxR * (A * A + B * B) * (A + B);
      const Tcl1 =
        (fcl * (Hcdyn * Ta + HR * Tr) + Tsk / Icldyn) /
        (fcl * (Hcdyn + HR) + 1 / Icldyn);
      if (Math.abs(Tcl - Tcl1) <= 0.001) break;
      Tcl = (Tcl + Tcl1) / 2;
    }

    const Texp = 28.56 + 0.115 * Ta + 0.641 * Pa;
    const Cres = 0.001516 * Met * (Texp - Ta);
    const Eres = 0.00127 * Met * (59.34 + 0.53 * Ta - 11.63 * Pa);
    const Conv = fcl * Hcdyn * (Tcl - Ta);
    const Rad = fcl * HR * (Tcl - Tr);
    let Emax = (Psk - Pa) / Rtdyn;
    let Ereq = Met - dStoreq - Cres - Eres - Conv - Rad;

    let wreq = 0;
    if (Emax <= 0) {
      Emax = 0;
      wreq = 0;
    } else {
      wreq = Ereq / Emax;
    }

    if (Ereq <= 0) {
      Ereq = 0;
      SWreq = 0;
    } else if (Emax <= 0) {
      SWreq = SWmax;
    } else if (wreq >= 1.7) {
      SWreq = SWmax;
    } else {
      const Eveff = wreq > 1 ? Math.pow(2 - wreq, 2) / 2 : 1 - (wreq * wreq) / 2;
      SWreq = Math.min(Ereq / Eveff, SWmax);
    }

    SWp = SWp * ConstSW + SWreq * (1 - ConstSW);
    let Ep = 0;
    if (SWp <= 0) {
      SWp = 0;
      Ep = 0;
    } else {
      const k = Emax / SWp;
      let wp = k >= 0.5 ? -k + Math.sqrt(k * k + 2) : 1;
      if (wp > wmax) wp = wmax;
      Ep = wp * Emax;
    }

    const dStorage = Ereq - Ep + dStoreq;
    let Tcr1 = Tcr0;
    for (let iter = 0; iter < 200; iter++) {
      TskTcrwg = Math.max(0.1, Math.min(0.3, 0.3 - 0.09 * (Tcr1 - 36.8)));
      Tcr = dStorage / (aux / 60) + (Tsk0 * TskTcrwg0) / 2 - (Tsk * TskTcrwg) / 2;
      Tcr = (Tcr + Tcr0 * (1 - TskTcrwg0 / 2)) / (1 - TskTcrwg / 2);
      if (Math.abs(Tcr - Tcr1) <= 0.001) break;
      Tcr1 = (Tcr1 + Tcr) / 2;
    }

    Tre = Tre0 + (2 * Tcr - 1.962 * Tre0 - 1.31) / 9;
    SWtot = SWtot + SWp + Eres;
    SWtotg = (SWtot * 2.67 * Adu) / 1.8 / 60;

    if (Dlimtcr === null && Tre >= treMax) Dlimtcr = Time;
    if (Dlimloss === null && SWtotg >= Dmax) Dlimloss = Time;
  }

  return { Tr, Tre, Tcr, Tsk, SWtotg, SWreq, SWp, Dlimtcr, Dlimloss, CORia };
}
