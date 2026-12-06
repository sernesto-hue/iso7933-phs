import { PHSParams } from './iso7933';

/**
 * Génère le programme Python 3 complet, structuré et normalisé
 * selon ISO 7933:2023 (Indice de sudation requise SWreq & modèle PHS) et ISO 7726.
 */
export function generateFullPythonProgram(params: PHSParams): string {
  return `#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Calcul de l'indice de sudation requise (SWreq) et du modèle de contrainte
thermique prévisible (PHS — Predicted Heat Strain) selon :
  - ISO 7933:2023 : Ergonomie des ambiances thermiques — Détermination
    analytique et interprétation de la contrainte thermique fondées sur
    le calcul de la contrainte thermique prévisible.
  - ISO 7726:1998 : Calcul de la température moyenne de rayonnement (tr)
    à partir du thermomètre à globe noir (convection forcée et naturelle).

Dépendances :
  - Bibliothèque standard Python (math, dataclasses, typing) pour le calcul
  - matplotlib (optionnel) pour l'affichage des graphiques
"""

from __future__ import annotations

import math
from dataclasses import dataclass, field
from typing import Dict, List, Optional, Tuple


@dataclass
class ParametresPHS:
    """Paramètres d'entrée du modèle ISO 7933:2023."""

    # Caractéristiques du sujet
    weight: float = ${params.Weight}          # Poids corporel (kg) [40..120]
    height: float = ${params.Height}          # Taille (m) [1.5..2.0]
    posture: int = ${params.Posture}            # 1=Debout, 2=Assis, 3=Accroupi
    accl: int = ${params.Accl}               # 1=Acclimaté, 0=Non acclimaté
    drink: int = ${params.Drink}              # 1=Accès libre à l'eau, 0=Sans boisson
    duration: int = ${params.Duration}           # Durée d'exposition (min) [1..1440]

    # Paramètres environnementaux (Tableau A.1)
    ta: float = ${params.Ta}              # Température de l'air (°C) [15..50]
    tg: float = ${params.Tg}              # Température du globe noir (°C) [15..120]
    diam: float = ${params.Diam}            # Diamètre du globe noir (cm) [5..30]
    va: float = ${params.Va}               # Vitesse de l'air (m/s) [0..3]
    rh: float = ${params.RH}              # Humidité relative (%) [0..100]

    # Activité & habillement
    m_watts: float = ${params.M}        # Métabolisme total (W)
    work_watts: float = ${params.Work}       # Travail mécanique externe (W)
    icl: float = ${params.Icl}              # Isolation thermique statique (clo) [0.1..1.0]
    ap: float = ${params.Ap}               # Fraction couverte par vêtement réfléchissant [0..1]
    fr: float = ${params.Fr}              # Émissivité / facteur de réflexion spécial [0.05..1.0]
    ecl: float = ${params.Ecl}             # Émissivité de la surface vêtue [0.1..1.0]

    # Déplacement
    walksp: float = ${params.Walksp}           # Vitesse de marche (m/s), 0 = calcul automatique
    defdir: int = ${params.defdir}             # 0=omnidirectionnelle, 1=unidirectionnelle
    theta: float = ${params.THETA}            # Angle marche / vent (degrés) [0..180]


@dataclass
class ResultatsPHS:
    """Résultats complets du calcul ISO 7933:2023 (SWreq et PHS)."""

    # Paramètres dérivés
    adu: float
    tr: float
    pa: float
    met: float
    ardu: float
    var: float
    walksp_eff: float
    icl_dyn: float
    itot_dyn: float
    rt_dyn: float
    im_dyn: float

    # Critères physiologiques (Annexe B)
    sw_max: float
    w_max: float
    d_max: float
    tre_max: float

    # Indices finaux (à t = duration)
    sw_req: float              # Indice de sudation requise final (W/m²)
    sw_req_gh: float           # Indice de sudation requise final (g/h)
    sw_req_max: float          # Pic de sudation requise sur la durée (W/m²)
    w_req: float               # Mouillure cutanée requise
    e_req: float               # Évaporation requise (W/m²)
    e_max: float               # Évaporation maximale admissible (W/m²)
    sw_p: float                # Débit sudoral prévisible final (W/m²)
    sw_p_gh: float             # Débit sudoral prévisible final (g/h)
    e_p: float                 # Débit évaporatif prévisible final (W/m²)
    w_p: float                 # Mouillure cutanée prévisible finale
    tre: float                 # Température rectale finale (°C)
    tcr: float                 # Température centrale finale (°C)
    tsk: float                 # Température cutanée finale (°C)
    tcl: float                 # Température de surface des vêtements (°C)
    sw_tot_g: float            # Perte hydrique cumulée totale (g)

    # Bilan thermique final (W/m²)
    conv: float
    rad: float
    cres: float
    eres: float
    d_storage: float

    # Durées limites d'exposition (None si non atteintes)
    dlim_tcr: Optional[int]
    dlim_loss: Optional[int]

    # Contrôles Tableau A.1
    alertes_validite: List[str] = field(default_factory=list)

    # Séries temporelles minute par minute
    temps: List[int] = field(default_factory=list)
    serie_tre: List[float] = field(default_factory=list)
    serie_tcr: List[float] = field(default_factory=list)
    serie_tsk: List[float] = field(default_factory=list)
    serie_sw_req: List[float] = field(default_factory=list)
    serie_sw_p: List[float] = field(default_factory=list)
    serie_e_req: List[float] = field(default_factory=list)
    serie_sw_tot_g: List[float] = field(default_factory=list)

    @property
    def duree_limite(self) -> Optional[int]:
        limites = [d for d in (self.dlim_tcr, self.dlim_loss) if d is not None]
        return min(limites) if limites else None

    @property
    def facteur_limitant(self) -> str:
        if self.dlim_tcr is None and self.dlim_loss is None:
            return "Aucun"
        if self.dlim_tcr is not None and self.dlim_loss is not None:
            if self.dlim_tcr < self.dlim_loss:
                return "Température rectale (critère B.6)"
            if self.dlim_loss < self.dlim_tcr:
                return "Perte hydrique (critère B.5)"
            return "Température rectale et perte hydrique simultanées"
        return (
            "Température rectale (critère B.6)"
            if self.dlim_tcr is not None
            else "Perte hydrique (critère B.5)"
        )


def calculer_temperature_rayonnante(
    ta: float,
    tg: float,
    va: float,
    diam_cm: float = 15.0,
    emissivite_globe: float = 0.95,
) -> float:
    """
    Calcule la température moyenne de rayonnement tr (°C) selon ISO 7726:1998.
    Sélectionne automatiquement le régime dominant (convection forcée ou naturelle).
    """
    d_m = max(diam_cm / 100.0, 0.01)
    dt = tg - ta

    # ISO 7726 : 1.10e8 / eps_g en convection forcée, 0.25e8 / eps_g en convection naturelle
    h_forcee = (1.10e8 * (max(va, 0.0) ** 0.6)) / (emissivite_globe * (d_m ** 0.4))
    h_naturelle = (0.25e8 / emissivite_globe) * ((abs(dt) / d_m) ** 0.25)

    terme_conv = max(h_forcee, h_naturelle) * dt
    valeur = max((tg + 273.15) ** 4 + terme_conv, 1.0)
    return (valeur ** 0.25) - 273.15


def wm2_vers_grammes_par_heure(debit_wm2: float, adu: float) -> float:
    """Convertit un débit sudoral de W/m² en g/h selon ISO 7933 (2.67 g/h pour Adu = 1.8 m²)."""
    return debit_wm2 * 2.67 * adu / 1.8


def verifier_plages_validite(
    ta: float, pa: float, tr: float, va: float, met: float, icl: float
) -> List[str]:
    """Vérifie la conformité des entrées au Tableau A.1 de la norme ISO 7933:2023."""
    alertes: List[str] = []
    if not (15.0 <= ta <= 50.0):
        alertes.append(f"ta = {ta:.1f} °C hors plage [15 ; 50] °C")
    if not (0.5 <= pa <= 4.5):
        alertes.append(f"pa = {pa:.2f} kPa hors plage [0.5 ; 4.5] kPa")
    if not (0.0 <= (tr - ta) <= 60.0):
        alertes.append(f"tr - ta = {tr - ta:.1f} °C hors plage [0 ; 60] °C")
    if not (0.0 <= va <= 3.0):
        alertes.append(f"va = {va:.2f} m/s hors plage [0 ; 3] m/s")
    if not (56.0 <= met <= 250.0):
        alertes.append(f"M = {met:.1f} W/m² hors plage [56 ; 250] W/m²")
    if not (0.1 <= icl <= 1.0):
        alertes.append(f"Icl = {icl:.2f} clo hors plage [0.1 ; 1.0] clo")
    return alertes


def calculer_indice_sudation_requise_phs(params: ParametresPHS) -> ResultatsPHS:
    """
    Implémentation standardisée du modèle PHS et de l'indice de sudation requise (SWreq)
    conformément à la norme ISO 7933:2023 (Annexe E) et ISO 7726.
    """
    # 1. Constantes de moyenne exponentielle (pas de temps = 1 min)
    const_teq = math.exp(-1.0 / 10.0)
    const_tsk = math.exp(-1.0 / 3.0)
    const_sw = math.exp(-1.0 / 10.0)

    # 2. Surface corporelle (DuBois) et capacité thermique (ISO 7933:2023 : 3490 J/(kg·K))
    adu = 0.202 * (params.weight ** 0.425) * (params.height ** 0.725)
    aux = 3490.0 * params.weight / adu

    # 3. Critères physiologiques (Annexe B : B.3, B.4, B.5, B.6)
    sw_max = 500.0 if params.accl == 1 else 400.0
    w_max = 1.0 if params.accl == 1 else 0.85
    d_max = (0.05 if params.drink == 1 else 0.03) * params.weight * 1000.0
    tre_max = 38.0

    # 4. Grandeurs environnementales et métaboliques
    tr = calculer_temperature_rayonnante(params.ta, params.tg, params.va, params.diam)
    pa = 0.6105 * math.exp(17.27 * params.ta / (params.ta + 237.3)) * (params.rh / 100.0)
    met = params.m_watts / adu
    work = params.work_watts / adu
    imst = 0.38

    alertes = verifier_plages_validite(params.ta, pa, tr, params.va, met, params.icl)

    # Fraction de surface effective de rayonnement selon la posture
    ardu_map: Dict[int, float] = {1: 0.77, 2: 0.70, 3: 0.67}
    if params.posture not in ardu_map:
        raise ValueError("La posture doit être 1 (debout), 2 (assis) ou 3 (accroupi).")
    ardu = ardu_map[params.posture]

    # 5. Propriétés vestimentaires statiques et dynamiques
    icl_st = params.icl * 0.155
    fcl = 1.0 + 0.3 * params.icl
    ia_st = 0.111
    itot_st = icl_st + ia_st / fcl

    if params.walksp > 0.0:
        walksp_eff = params.walksp
        if params.defdir == 1:
            var = abs(params.va - walksp_eff * math.cos(math.radians(params.theta)))
        else:
            var = max(params.va, walksp_eff)
    else:
        walksp_eff = max(0.0, min(0.0052 * (met - 58.0), 0.7))
        var = params.va

    # Plafonnement normalisé de Vaux (3.0 m/s) et Waux (1.5 m/s)
    vaux = min(var, 3.0)
    waux = min(walksp_eff, 1.5)

    cor_cl = min(
        1.0,
        1.044 * math.exp((0.066 * vaux - 0.398) * vaux + (0.094 * waux - 0.378) * waux),
    )
    cor_ia = min(
        1.0,
        math.exp((0.047 * vaux - 0.472) * vaux + (0.117 * waux - 0.342) * waux),
    )
    cor_tot = (
        ((0.6 - params.icl) * cor_ia + params.icl * cor_cl) / 0.6
        if params.icl <= 0.6
        else cor_cl
    )

    itot_dyn = itot_st * cor_tot
    ia_dyn = cor_ia * ia_st
    icl_dyn = max(itot_dyn - ia_dyn / fcl, 1e-4)

    cor_e = (2.6 * cor_tot - 6.5) * cor_tot + 4.9
    im_dyn = min(imst * cor_e, 0.9)
    rt_dyn = itot_dyn / im_dyn / 16.7

    # Coefficients auxiliaires de convection et rayonnement
    z_conv = 8.7 * (var ** 0.6) if var > 1.0 else (3.5 + 5.2 * var)
    aux_r = 5.67e-8 * ardu
    fcl_r = (1.0 - params.ap) * params.ecl + params.ap * params.fr

    # Échanges respiratoires
    t_exp = 28.56 + 0.115 * params.ta + 0.641 * pa
    cres = 0.001516 * met * (t_exp - params.ta)
    eres = 0.00127 * met * (59.34 + 0.53 * params.ta - 11.63 * pa)

    # 6. Initialisation des variables d'état
    tre = 36.8
    tcr = 36.8
    tsk = 34.1
    tcreq = 36.8
    tsk_tcr_wg = 0.3
    sw_p = 0.0
    sw_tot = 0.0
    sw_tot_g = 0.0
    sw_req_max = 0.0
    dlim_tcr: Optional[int] = None
    dlim_loss: Optional[int] = None

    # Valeurs finales conservées
    sw_req = w_req = e_req = e_max = e_p = w_p = 0.0
    tcl = tr + 0.1
    conv = rad = d_storage = 0.0

    # Séries temporelles
    temps: List[int] = []
    serie_tre: List[float] = []
    serie_tcr: List[float] = []
    serie_tsk: List[float] = []
    serie_sw_req: List[float] = []
    serie_sw_p: List[float] = []
    serie_e_req: List[float] = []
    serie_sw_tot_g: List[float] = []

    # 7. Intégration minute par minute
    for minute in range(1, int(params.duration) + 1):
        tre0, tcr0, tsk0 = tre, tcr, tsk
        tcreq0, wg0 = tcreq, tsk_tcr_wg

        # Température centrale d'équilibre et stockage associé
        tcreq_m = 0.0036 * met + 36.6
        tcreq = tcreq0 * const_teq + tcreq_m * (1.0 - const_teq)
        d_storeq = (aux / 60.0) * (tcreq - tcreq0) * (1.0 - wg0)

        # Température cutanée d'équilibre (modèle vêtu / nu + interpolation)
        tskeq_cl = (
            12.165
            + 0.02017 * params.ta
            + 0.04361 * tr
            + 0.19354 * pa
            - 0.25315 * params.va
            + 0.005346 * met
            + 0.51274 * tre
        )
        tskeq_nu = (
            7.191
            + 0.064 * params.ta
            + 0.061 * tr
            + 0.198 * pa
            - 0.348 * params.va
            + 0.616 * tre
        )

        if params.icl >= 0.6:
            tskeq = tskeq_cl
        elif params.icl <= 0.2:
            tskeq = tskeq_nu
        else:
            tskeq = tskeq_nu + 2.5 * (tskeq_cl - tskeq_nu) * (params.icl - 0.2)

        tsk = tskeq if minute == 1 else tsk0 * const_tsk + tskeq * (1.0 - const_tsk)
        psk = 0.6105 * math.exp(17.27 * tsk / (tsk + 237.3))

        # Résolution itérative de Tcl (identique à (A^4-B^4)/(A-B), sans singularité)
        tcl = tr + 0.1
        hc_dyn = z_conv
        hr = 0.0
        for _ in range(200):
            hc_dyn = max(z_conv, 2.38 * (abs(tcl - params.ta) ** 0.25))
            a_k = tcl + 273.15
            b_k = tr + 273.15
            hr = fcl_r * aux_r * (a_k * a_k + b_k * b_k) * (a_k + b_k)
            tcl1 = (
                fcl * (hc_dyn * params.ta + hr * tr) + tsk / icl_dyn
            ) / (fcl * (hc_dyn + hr) + 1.0 / icl_dyn)
            if abs(tcl - tcl1) <= 0.001:
                tcl = tcl1
                break
            tcl = 0.5 * (tcl + tcl1)

        # Échanges par convection, rayonnement et bilan évaporatif
        conv = fcl * hc_dyn * (tcl - params.ta)
        rad = fcl * hr * (tcl - tr)
        e_max = max(0.0, (psk - pa) / rt_dyn)
        e_req = met - d_storeq - work - cres - eres - conv - rad

        # Calcul de l'indice de sudation requise (SWreq) et de la mouillure (wreq)
        if e_req <= 0.0:
            e_req = 0.0
            w_req = 0.0
            sw_req = 0.0
        elif e_max <= 0.0:
            w_req = 1.7
            sw_req = sw_max
        else:
            w_req = e_req / e_max
            if w_req >= 1.7:
                w_req = 1.7
                sw_req = sw_max
            else:
                ev_eff = (
                    ((2.0 - w_req) ** 2) / 2.0
                    if w_req > 1.0
                    else (1.0 - (w_req ** 2) / 2.0)
                )
                sw_req = min(e_req / ev_eff, sw_max)

        sw_req_max = max(sw_req_max, sw_req)

        # Débit sudoral et évaporation prévisibles
        sw_p = sw_p * const_sw + sw_req * (1.0 - const_sw)
        if sw_p <= 0.0:
            sw_p = 0.0
            w_p = 0.0
            e_p = 0.0
        else:
            k_ratio = e_max / sw_p
            w_p = (-k_ratio + math.sqrt(k_ratio * k_ratio + 2.0)) if k_ratio >= 0.5 else 1.0
            w_p = min(w_p, w_max)
            e_p = w_p * e_max

        # Stockage thermique net et calcul itératif de Tcr
        d_storage = e_req - e_p + d_storeq
        tcr1 = tcr0
        for _ in range(200):
            tsk_tcr_wg = max(0.1, min(0.3, 0.3 - 0.09 * (tcr1 - 36.8)))
            tcr = (
                d_storage / (aux / 60.0)
                + (tsk0 * wg0) / 2.0
                - (tsk * tsk_tcr_wg) / 2.0
            )
            tcr = (tcr + tcr0 * (1.0 - wg0 / 2.0)) / (1.0 - tsk_tcr_wg / 2.0)
            if abs(tcr - tcr1) <= 0.001:
                break
            tcr1 = 0.5 * (tcr1 + tcr)

        # Température rectale (Tre) et perte hydrique cumulée
        tre = tre0 + (2.0 * tcr - 1.962 * tre0 - 1.31) / 9.0
        sw_tot += sw_p + eres
        sw_tot_g = sw_tot * 2.67 * adu / 1.8 / 60.0

        # Durées limites d'exposition
        if dlim_tcr is None and tre >= tre_max:
            dlim_tcr = minute
        if dlim_loss is None and sw_tot_g >= d_max:
            dlim_loss = minute

        # Enregistrement des séries
        temps.append(minute)
        serie_tre.append(tre)
        serie_tcr.append(tcr)
        serie_tsk.append(tsk)
        serie_sw_req.append(sw_req)
        serie_sw_p.append(sw_p)
        serie_e_req.append(e_req)
        serie_sw_tot_g.append(sw_tot_g)

    return ResultatsPHS(
        adu=adu,
        tr=tr,
        pa=pa,
        met=met,
        ardu=ardu,
        var=var,
        walksp_eff=walksp_eff,
        icl_dyn=icl_dyn,
        itot_dyn=itot_dyn,
        rt_dyn=rt_dyn,
        im_dyn=im_dyn,
        sw_max=sw_max,
        w_max=w_max,
        d_max=d_max,
        tre_max=tre_max,
        sw_req=sw_req,
        sw_req_gh=wm2_vers_grammes_par_heure(sw_req, adu),
        sw_req_max=sw_req_max,
        w_req=w_req,
        e_req=e_req,
        e_max=e_max,
        sw_p=sw_p,
        sw_p_gh=wm2_vers_grammes_par_heure(sw_p, adu),
        e_p=e_p,
        w_p=w_p,
        tre=tre,
        tcr=tcr,
        tsk=tsk,
        tcl=tcl,
        sw_tot_g=sw_tot_g,
        conv=conv,
        rad=rad,
        cres=cres,
        eres=eres,
        d_storage=d_storage,
        dlim_tcr=dlim_tcr,
        dlim_loss=dlim_loss,
        alertes_validite=alertes,
        temps=temps,
        serie_tre=serie_tre,
        serie_tcr=serie_tcr,
        serie_tsk=serie_tsk,
        serie_sw_req=serie_sw_req,
        serie_sw_p=serie_sw_p,
        serie_e_req=serie_e_req,
        serie_sw_tot_g=serie_sw_tot_g,
    )


def afficher_rapport(params: ParametresPHS, res: ResultatsPHS) -> None:
    """Affiche un rapport complet et structuré des résultats ISO 7933:2023."""
    print("\\n" + "=" * 68)
    print("  ISO 7933:2023 — INDICE DE SUDATION REQUISE (SWreq) & MODÈLE PHS")
    print("=" * 68)
    print(f"  Surface corporelle (DuBois)     : {res.adu:.2f} m²")
    print(f"  Température rayonnante (ISO7726): {res.tr:.2f} °C  (tr - ta = {res.tr - params.ta:.2f} °C)")
    print(f"  Pression de vapeur d'eau (pa)   : {res.pa:.2f} kPa")
    print(f"  Métabolisme spécifique (M)      : {res.met:.1f} W/m²")
    print(f"  Isolation dynamique (Icl,dyn)   : {res.icl_dyn:.3f} m²·K/W | Rt,dyn = {res.rt_dyn:.4f} m²·kPa/W")

    if res.alertes_validite:
        print("\\n  [AVERTISSEMENT — Plages de validité Tableau A.1]")
        for alerte in res.alertes_validite:
            print(f"    • {alerte}")

    print("\\n--- Indice de sudation requise & bilan évaporatif ---")
    print(f"  Sudation requise finale (SWreq) : {res.sw_req:.1f} W/m²  ({res.sw_req_gh:.0f} g/h)")
    print(f"  Pic de sudation requise         : {res.sw_req_max:.1f} W/m²")
    print(f"  Sudation prévisible (SWp)       : {res.sw_p:.1f} W/m²  ({res.sw_p_gh:.0f} g/h)")
    print(f"  Évaporation requise (Ereq)      : {res.e_req:.1f} W/m²")
    print(f"  Évaporation maximale (Emax)     : {res.e_max:.1f} W/m²")
    print(f"  Mouillure requise / prévisible  : wreq = {res.w_req:.2f} | wp = {res.w_p:.2f} (wmax = {res.w_max:.2f})")

    print("\\n--- Contrainte thermique finale ---")
    print(f"  Température rectale (Tre)       : {res.tre:.2f} °C  (limite B.6 : {res.tre_max:.1f} °C)")
    print(f"  Température centrale (Tcr)      : {res.tcr:.2f} °C")
    print(f"  Température cutanée (Tsk)       : {res.tsk:.2f} °C")
    print(f"  Perte hydrique totale           : {res.sw_tot_g:.0f} g  (limite B.5 : {res.d_max:.0f} g)")

    print("\\n--- Durée limite d'exposition (Dlim) ---")
    if res.duree_limite is not None:
        print(f"  Durée limite admissible         : {res.duree_limite} min")
        print(f"  Facteur limitant                : {res.facteur_limitant}")
    else:
        print(f"  Aucune limite atteinte sur la durée spécifiée ({params.duration} min).")
    print("=" * 68)


def tracer_graphiques(params: ParametresPHS, res: ResultatsPHS) -> None:
    """Trace les 6 graphiques d'analyse PHS et SWreq avec Matplotlib."""
    import matplotlib.pyplot as plt

    fig, axs = plt.subplots(2, 2, figsize=(13, 9))
    fig.suptitle(
        "ISO 7933:2023 — Indice de sudation requise (SWreq) et modèle PHS",
        fontsize=13,
        fontweight="bold",
    )

    # 1. Débits sudoraux (SWreq, SWp, Ereq)
    ax = axs[0, 0]
    ax.plot(res.temps, res.serie_sw_req, color="#d97706", linewidth=2, label="SWreq (requise)")
    ax.plot(res.temps, res.serie_sw_p, color="#2563eb", linewidth=1.8, label="SWp (prévisible)")
    ax.plot(res.temps, res.serie_e_req, color="#64748b", linestyle=":", label="Ereq")
    ax.axhline(res.sw_max, color="#dc2626", linestyle="--", label=f"SWmax ({res.sw_max:.0f} W/m²)")
    ax.set_title("Débits sudoraux et évaporation requise (W/m²)")
    ax.set_xlabel("Temps (min)")
    ax.set_ylabel("W/m²")
    ax.grid(True, alpha=0.3)
    ax.legend(fontsize=8)

    # 2. Températures corporelles
    ax = axs[0, 1]
    ax.plot(res.temps, res.serie_tre, color="#dc2626", linewidth=2, label="Tre (rectale)")
    ax.plot(res.temps, res.serie_tcr, color="#2563eb", linewidth=1.5, label="Tcr (centrale)")
    ax.plot(res.temps, res.serie_tsk, color="#0d9488", linewidth=1.5, label="Tsk (cutanée)")
    ax.axhline(res.tre_max, color="#dc2626", linestyle="--", label="Limite B.6 (38.0 °C)")
    if res.dlim_tcr is not None:
        ax.axvline(res.dlim_tcr, color="#0f172a", linestyle=":", label=f"Dlim,tcr = {res.dlim_tcr} min")
    ax.set_title("Évolution des températures corporelles (°C)")
    ax.set_xlabel("Temps (min)")
    ax.set_ylabel("°C")
    ax.grid(True, alpha=0.3)
    ax.legend(fontsize=8)

    # 3. Perte hydrique cumulée
    ax = axs[1, 0]
    ax.plot(res.temps, res.serie_sw_tot_g, color="#0d9488", linewidth=2, label="Perte hydrique cumulée")
    ax.axhline(res.d_max, color="#dc2626", linestyle="--", label=f"Limite B.5 ({res.d_max:.0f} g)")
    if res.dlim_loss is not None:
        ax.axvline(res.dlim_loss, color="#0f172a", linestyle=":", label=f"Dlim,loss = {res.dlim_loss} min")
    ax.set_title("Perte hydrique cumulée (g)")
    ax.set_xlabel("Temps (min)")
    ax.set_ylabel("Grammes (g)")
    ax.grid(True, alpha=0.3)
    ax.legend(fontsize=8)

    # 4. Bilan thermique final
    ax = axs[1, 1]
    postes = ["Métabolisme M", "Convection C", "Rayonnement R", "Respiration", "Évap. Ep", "Stockage dS"]
    valeurs = [res.met, -res.conv, -res.rad, -(res.cres + res.eres), -res.e_p, res.d_storage]
    couleurs = ["#2563eb" if v >= 0 else "#0d9488" for v in valeurs]
    ax.barh(postes, valeurs, color=couleurs)
    ax.axvline(0, color="#334155", linewidth=0.8)
    ax.set_title("Bilan des échanges thermiques à t = fin (W/m²)")
    ax.set_xlabel("W/m² (+ gain thermique / - perte thermique)")
    ax.grid(True, axis="x", alpha=0.3)

    plt.tight_layout(rect=[0, 0, 1, 0.95])
    plt.show()


def _saisir_flottant(libelle: str, defaut: float, vmin: float, vmax: float, unite: str = "") -> float:
    while True:
        brut = input(f"{libelle} [{defaut}] {unite}: ").strip()
        try:
            val = float(brut) if brut else defaut
            if vmin <= val <= vmax:
                return val
            print(f"  Erreur : la valeur doit être comprise entre {vmin} et {vmax} {unite}.")
        except ValueError:
            print("  Erreur : veuillez entrer un nombre valide.")


def saisir_parametres_cli() -> ParametresPHS:
    """Interface interactive en ligne de commande (ordre corrigé : va avant validation tr - ta)."""
    print("=== Saisie des paramètres ISO 7933:2023 (Entrée = valeur par défaut) ===")
    weight = _saisir_flottant("Poids corporel", 75.0, 40.0, 120.0, "kg")
    height = _saisir_flottant("Taille", 1.80, 1.50, 2.00, "m")
    posture = int(_saisir_flottant("Posture (1=debout, 2=assis, 3=accroupi)", 1, 1, 3))
    accl = int(_saisir_flottant("Acclimaté ? (1=oui, 0=non)", 1, 0, 1))
    drink = int(_saisir_flottant("Accès libre à l'eau ? (1=oui, 0=non)", 1, 0, 1))
    duration = int(_saisir_flottant("Durée d'exposition", 480, 1, 1440, "min"))

    ta = _saisir_flottant("Température de l'air (ta)", 35.0, 15.0, 50.0, "°C")
    va = _saisir_flottant("Vitesse de l'air (va)", 1.0, 0.0, 3.0, "m/s")
    tg = _saisir_flottant("Température du globe noir (tg)", 50.0, 15.0, 120.0, "°C")
    diam = _saisir_flottant("Diamètre du globe noir", 15.0, 5.0, 30.0, "cm")
    rh = _saisir_flottant("Humidité relative", 30.0, 0.0, 100.0, "%")

    m_watts = _saisir_flottant("Métabolisme total (M)", 250.0, 100.0, 800.0, "W")
    icl = _saisir_flottant("Isolation vestimentaire (Icl)", 1.0, 0.1, 1.0, "clo")
    ap = _saisir_flottant("Fraction vêtement réfléchissant (Ap)", 0.0, 0.0, 1.0)
    fr = _saisir_flottant("Émissivité vêtement réfléchissant (Fr)", 0.42, 0.05, 1.0) if ap > 0 else 0.42
    ecl = _saisir_flottant("Émissivité surface vêtue (Ecl)", 0.97, 0.1, 1.0)
    walksp = _saisir_flottant("Vitesse de marche (0 = auto)", 0.0, 0.0, 1.5, "m/s")

    return ParametresPHS(
        weight=weight,
        height=height,
        posture=posture,
        accl=accl,
        drink=drink,
        duration=duration,
        ta=ta,
        tg=tg,
        diam=diam,
        va=va,
        rh=rh,
        m_watts=m_watts,
        icl=icl,
        ap=ap,
        fr=fr,
        ecl=ecl,
        walksp=walksp,
    )


if __name__ == "__main__":
    # Exécution directe avec les paramètres configurés ci-dessus
    # (Remplacez par saisir_parametres_cli() pour le mode interactif)
    parametres = ParametresPHS()
    resultats = calculer_indice_sudation_requise_phs(parametres)
    afficher_rapport(parametres, resultats)

    try:
        tracer_graphiques(parametres, resultats)
    except ImportError:
        print("\\nNote : installez matplotlib pour afficher les courbes (pip install matplotlib).")
`;
}

/**
 * Génère un script concis pré-rempli avec les paramètres actuels du simulateur.
 */
export function generateQuickPythonScript(params: PHSParams): string {
  return `"""
Script autonome ISO 7933:2023 — Exécution directe avec vos paramètres actuels.
Importe ou complète le module iso7933_sudation_requise.py.
"""

from iso7933_sudation_requise import (
    ParametresPHS,
    afficher_rapport,
    calculer_indice_sudation_requise_phs,
    tracer_graphiques,
)

params = ParametresPHS(
    weight=${params.Weight},
    height=${params.Height},
    posture=${params.Posture},       # 1=Debout, 2=Assis, 3=Accroupi
    accl=${params.Accl},          # 1=Acclimaté, 0=Non acclimaté
    drink=${params.Drink},         # 1=Avec boisson (5%), 0=Sans boisson (3%)
    duration=${params.Duration},      # Durée d'exposition (min)
    ta=${params.Ta},          # Température de l'air (°C)
    tg=${params.Tg},          # Température du globe noir (°C)
    diam=${params.Diam},        # Diamètre du globe noir (cm)
    va=${params.Va},          # Vitesse de l'air (m/s)
    rh=${params.RH},          # Humidité relative (%)
    m_watts=${params.M},       # Métabolisme total (W)
    work_watts=${params.Work},    # Travail mécanique externe (W)
    icl=${params.Icl},         # Isolation vestimentaire (clo)
    ap=${params.Ap},          # Fraction vêtement réfléchissant
    fr=${params.Fr},          # Facteur réflexion/émissivité vêtement spécial
    ecl=${params.Ecl},         # Émissivité surface vêtue
    walksp=${params.Walksp},      # Vitesse de marche (m/s)
    defdir=${params.defdir},        # 0=omnidirectionnel, 1=unidirectionnel
    theta=${params.THETA},         # Angle vent / marche (degrés)
)

res = calculer_indice_sudation_requise_phs(params)
afficher_rapport(params, res)
tracer_graphiques(params, res)
`;
}

/**
 * Génère un fichier Jupyter Notebook (.ipynb, nbformat 4) prêt pour Google Colab / Jupyter.
 */
export function generateJupyterNotebookJson(params: PHSParams): string {
  const fullCode = generateFullPythonProgram(params);
  const codeLines = fullCode.split('\n').map((line, i, arr) =>
    i < arr.length - 1 ? line + '\n' : line
  );

  const notebook = {
    nbformat: 4,
    nbformat_minor: 5,
    metadata: {
      kernelspec: {
        display_name: 'Python 3',
        language: 'python',
        name: 'python3',
      },
      language_info: {
        name: 'python',
        version: '3.10',
      },
    },
    cells: [
      {
        cell_type: 'markdown',
        metadata: {},
        source: [
          '# ISO 7933:2023 — Indice de sudation requise (SWreq) & Modèle PHS\n',
          '\n',
          'Implémentation Python standardisée selon **ISO 7933:2023** (Annexe B et Annexe E) et **ISO 7726:1998** (température moyenne de rayonnement en convection forcée et naturelle).\n',
        ],
      },
      {
        cell_type: 'code',
        execution_count: null,
        metadata: {},
        outputs: [],
        source: codeLines,
      },
    ],
  };

  return JSON.stringify(notebook, null, 2);
}
