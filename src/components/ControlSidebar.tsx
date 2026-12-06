import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RotateCcw } from 'lucide-react';
import {
  DEFAULT_PARAMS,
  PHSParams,
  PHSResult,
  PostureCode,
  SCENARIO_PRESETS,
} from '../lib/iso7933';

interface ControlSidebarProps {
  params: PHSParams;
  result: PHSResult;
  onChange: (next: PHSParams) => void;
}

interface SliderControlProps {
  label: string;
  symbol: string;
  unit: string;
  value: number;
  min: number;
  max: number;
  step: number;
  decimals?: number;
  warning?: boolean;
  onChange: (val: number) => void;
}

function SliderControl({
  label,
  symbol,
  unit,
  value,
  min,
  max,
  step,
  decimals = 1,
  warning = false,
  onChange,
}: SliderControlProps) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-baseline justify-between gap-2">
        <label className="text-[13px] font-medium text-slate-700 leading-tight">
          {label}{' '}
          <span className="font-mono text-xs text-slate-400">({symbol})</span>
        </label>
        <div className="flex items-center gap-1 shrink-0">
          {warning && (
            <span
              className="text-amber-600 text-xs font-mono"
              title="Hors plage Tableau A.1 ISO 7933:2023"
            >
              ▲
            </span>
          )}
          <input
            type="number"
            value={Number.isFinite(value) ? Number(value.toFixed(decimals)) : 0}
            min={min}
            max={max}
            step={step}
            onChange={(e) => {
              const parsed = parseFloat(e.target.value);
              if (!Number.isNaN(parsed)) {
                onChange(parsed);
              }
            }}
            className={`w-[68px] text-right font-mono tabular-nums text-[13px] font-medium px-1.5 py-0.5 rounded border bg-white focus:outline-none focus:border-blue-600 ${
              warning
                ? 'border-amber-400 text-amber-800'
                : 'border-slate-200 text-slate-900'
            }`}
          />
          {unit && (
            <span className="font-mono text-[11px] text-slate-500 min-w-[26px]">
              {unit}
            </span>
          )}
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={Math.min(max, Math.max(min, value))}
        onChange={(e) => onChange(parseFloat(e.target.value))}
        className="w-full h-1.5 bg-slate-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
      />
    </div>
  );
}

export const ControlSidebar: React.FC<ControlSidebarProps> = ({
  params,
  result,
  onChange,
}) => {
  const [openGroups, setOpenGroups] = useState<{
    env: boolean;
    subject: boolean;
    clothing: boolean;
  }>({
    env: true,
    subject: true,
    clothing: true,
  });

  const update = <K extends keyof PHSParams>(key: K, val: PHSParams[K]) => {
    onChange({ ...params, [key]: val });
  };

  const toggleGroup = (key: 'env' | 'subject' | 'clothing') => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const checkMap = new Map(result.validityChecks.map((c) => [c.id, c]));

  const activePresetId =
    SCENARIO_PRESETS.find((preset) => {
      const p = preset.params;
      return (
        p.Ta === params.Ta &&
        p.Tg === params.Tg &&
        p.Va === params.Va &&
        p.RH === params.RH &&
        p.M === params.M &&
        p.Icl === params.Icl &&
        p.Posture === params.Posture &&
        p.Accl === params.Accl &&
        p.Drink === params.Drink &&
        p.Duration === params.Duration
      );
    })?.id ?? null;

  return (
    <aside className="w-full lg:w-[356px] shrink-0 bg-white border-b lg:border-b-0 lg:border-r border-slate-200 flex flex-col">
      {/* En-tête de panneau & préréglages */}
      <div className="px-5 py-4 border-b border-slate-200">
        <div className="flex items-center justify-between gap-2 mb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Paramètres d&apos;exposition
          </h2>
          <button
            type="button"
            onClick={() => onChange({ ...DEFAULT_PARAMS })}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 hover:text-blue-600 transition-colors cursor-pointer"
            title="Réinitialiser aux paramètres de votre essai"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Réinitialiser
          </button>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          {SCENARIO_PRESETS.map((preset) => {
            const isSelected = activePresetId === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => onChange({ ...preset.params })}
                className={`text-left px-2.5 py-1.5 rounded text-xs font-medium border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-blue-50 border-blue-600 text-blue-700'
                    : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {preset.shortLabel}
              </button>
            );
          })}
        </div>
      </div>

      {/* Grandeurs dérivées rapides (unboxed) */}
      <div className="px-5 py-2.5 bg-slate-50 border-b border-slate-200 text-[12px] text-slate-600 font-mono tabular-nums flex flex-wrap items-center gap-x-3 gap-y-1">
        <span>
          t<sub>r</sub> = <strong className="text-slate-900">{result.Tr.toFixed(1)} °C</strong>
        </span>
        <span className="text-slate-300">·</span>
        <span>
          p<sub>a</sub> = <strong className="text-slate-900">{result.Pa.toFixed(2)} kPa</strong>
        </span>
        <span className="text-slate-300">·</span>
        <span>
          A<sub>Du</sub> = <strong className="text-slate-900">{result.Adu.toFixed(2)} m²</strong>
        </span>
        <span className="text-slate-300">·</span>
        <span>
          M = <strong className="text-slate-900">{result.Met.toFixed(0)} W/m²</strong>
        </span>
      </div>

      {/* Groupes de paramètres */}
      <div className="divide-y divide-slate-200 overflow-y-auto">
        {/* 1. Environnement */}
        <section>
          <button
            type="button"
            onClick={() => toggleGroup('env')}
            className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-slate-900">
              1. Ambiance thermique (ISO 7726)
            </span>
            {openGroups.env ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {openGroups.env && (
            <div className="px-5 pb-4 space-y-3.5">
              <SliderControl
                label="Température de l'air"
                symbol="ta"
                unit="°C"
                value={params.Ta}
                min={15}
                max={55}
                step={0.5}
                warning={!checkMap.get('ta')?.valid}
                onChange={(v) => update('Ta', v)}
              />
              <SliderControl
                label="Température globe noir"
                symbol="tg"
                unit="°C"
                value={params.Tg}
                min={15}
                max={100}
                step={0.5}
                warning={!checkMap.get('tr_ta')?.valid}
                onChange={(v) => update('Tg', v)}
              />
              <SliderControl
                label="Vitesse de l'air"
                symbol="va"
                unit="m/s"
                value={params.Va}
                min={0}
                max={3.5}
                step={0.1}
                warning={!checkMap.get('va')?.valid}
                onChange={(v) => update('Va', v)}
              />
              <SliderControl
                label="Humidité relative"
                symbol="HR"
                unit="%"
                value={params.RH}
                min={5}
                max={100}
                step={1}
                decimals={0}
                warning={!checkMap.get('pa')?.valid}
                onChange={(v) => update('RH', v)}
              />
              <SliderControl
                label="Diamètre globe noir"
                symbol="D"
                unit="cm"
                value={params.Diam}
                min={5}
                max={30}
                step={1}
                decimals={0}
                onChange={(v) => update('Diam', v)}
              />
              <p className="text-[11px] text-slate-500 font-mono">
                Régime globe :{' '}
                <span className="text-slate-700">
                  {result.TrConvRegime === 'forced'
                    ? 'convection forcée'
                    : 'convection naturelle'}
                </span>{' '}
                · t<sub>r</sub> − t<sub>a</sub> ={' '}
                <span
                  className={
                    checkMap.get('tr_ta')?.valid
                      ? 'text-slate-700'
                      : 'text-amber-700 font-semibold'
                  }
                >
                  {(result.Tr - params.Ta).toFixed(1)} °C
                </span>
              </p>
            </div>
          )}
        </section>

        {/* 2. Sujet & Critères Annexe B */}
        <section>
          <button
            type="button"
            onClick={() => toggleGroup('subject')}
            className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-slate-900">
              2. Sujet, durée &amp; critères (Annexe B)
            </span>
            {openGroups.subject ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {openGroups.subject && (
            <div className="px-5 pb-4 space-y-3.5">
              <SliderControl
                label="Durée d'exposition"
                symbol="t"
                unit="min"
                value={params.Duration}
                min={30}
                max={600}
                step={10}
                decimals={0}
                onChange={(v) => update('Duration', Math.round(v))}
              />
              <SliderControl
                label="Poids corporel"
                symbol="m"
                unit="kg"
                value={params.Weight}
                min={40}
                max={120}
                step={1}
                decimals={0}
                onChange={(v) => update('Weight', v)}
              />
              <SliderControl
                label="Taille"
                symbol="H"
                unit="m"
                value={params.Height}
                min={1.5}
                max={2.0}
                step={0.01}
                decimals={2}
                onChange={(v) => update('Height', v)}
              />

              {/* Posture */}
              <div className="space-y-1.5">
                <span className="block text-[13px] font-medium text-slate-700">
                  Posture <span className="font-mono text-xs text-slate-400">(Ar/Adu = {result.Ardu.toFixed(2)})</span>
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { code: 1 as PostureCode, label: 'Debout' },
                      { code: 2 as PostureCode, label: 'Assis' },
                      { code: 3 as PostureCode, label: 'Accroupi' },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.code}
                      type="button"
                      onClick={() => update('Posture', item.code)}
                      className={`py-1.5 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        params.Posture === item.code
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Acclimatation */}
              <div className="grid grid-cols-2 gap-3 pt-0.5">
                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">
                    Acclimatation
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => update('Accl', 1)}
                      className={`py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        params.Accl === 1
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Oui
                    </button>
                    <button
                      type="button"
                      onClick={() => update('Accl', 0)}
                      className={`py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        params.Accl === 0
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Non
                    </button>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block text-xs font-medium text-slate-700">
                    Accès boisson
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    <button
                      type="button"
                      onClick={() => update('Drink', 1)}
                      className={`py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        params.Drink === 1
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Libre
                    </button>
                    <button
                      type="button"
                      onClick={() => update('Drink', 0)}
                      className={`py-1 text-xs font-medium rounded border transition-colors cursor-pointer ${
                        params.Drink === 0
                          ? 'bg-slate-900 border-slate-900 text-white'
                          : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      Sans
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 3. Métabolisme, habillement & marche */}
        <section>
          <button
            type="button"
            onClick={() => toggleGroup('clothing')}
            className="w-full px-5 py-3 flex items-center justify-between text-left hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <span className="text-xs font-semibold text-slate-900">
              3. Métabolisme, habillement &amp; marche
            </span>
            {openGroups.clothing ? (
              <ChevronDown className="w-4 h-4 text-slate-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-slate-400" />
            )}
          </button>

          {openGroups.clothing && (
            <div className="px-5 pb-5 space-y-3.5">
              <SliderControl
                label="Métabolisme total"
                symbol="M"
                unit="W"
                value={params.M}
                min={100}
                max={650}
                step={10}
                decimals={0}
                warning={!checkMap.get('M')?.valid}
                onChange={(v) => update('M', v)}
              />
              <SliderControl
                label="Isolation statique"
                symbol="Icl"
                unit="clo"
                value={params.Icl}
                min={0.1}
                max={1.2}
                step={0.05}
                decimals={2}
                warning={!checkMap.get('Icl')?.valid}
                onChange={(v) => update('Icl', v)}
              />
              <SliderControl
                label="Vêtement réfléchissant"
                symbol="Ap"
                unit=""
                value={params.Ap}
                min={0}
                max={1}
                step={0.05}
                decimals={2}
                onChange={(v) => update('Ap', v)}
              />
              {params.Ap > 0 && (
                <SliderControl
                  label="Facteur réflexion"
                  symbol="Fr"
                  unit=""
                  value={params.Fr}
                  min={0.05}
                  max={1}
                  step={0.01}
                  decimals={2}
                  onChange={(v) => update('Fr', v)}
                />
              )}
              <SliderControl
                label="Émissivité vêtue"
                symbol="Ecl"
                unit=""
                value={params.Ecl}
                min={0.1}
                max={1}
                step={0.01}
                decimals={2}
                onChange={(v) => update('Ecl', v)}
              />
              <SliderControl
                label="Vitesse de marche"
                symbol="vw"
                unit="m/s"
                value={params.Walksp}
                min={0}
                max={1.5}
                step={0.1}
                decimals={1}
                onChange={(v) => update('Walksp', v)}
              />
              {params.Walksp === 0 && (
                <p className="text-[11px] text-slate-500 font-mono">
                  Marche auto (ISO 7933) : v<sub>w,eff</sub> ={' '}
                  <span className="text-slate-700">{result.WalkspEff.toFixed(2)} m/s</span>
                </p>
              )}
              {params.Walksp > 0 && (
                <div className="space-y-2.5 pt-1 border-t border-slate-100">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-600 font-medium">Direction marche</span>
                    <div className="flex gap-1">
                      <button
                        type="button"
                        onClick={() => update('defdir', 0)}
                        className={`px-2 py-0.5 rounded border text-xs cursor-pointer ${
                          params.defdir === 0
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        Omni
                      </button>
                      <button
                        type="button"
                        onClick={() => update('defdir', 1)}
                        className={`px-2 py-0.5 rounded border text-xs cursor-pointer ${
                          params.defdir === 1
                            ? 'bg-slate-900 border-slate-900 text-white'
                            : 'bg-white border-slate-200 text-slate-600'
                        }`}
                      >
                        Angle θ
                      </button>
                    </div>
                  </div>
                  {params.defdir === 1 && (
                    <SliderControl
                      label="Angle marche / air"
                      symbol="θ"
                      unit="°"
                      value={params.THETA}
                      min={0}
                      max={180}
                      step={5}
                      decimals={0}
                      onChange={(v) => update('THETA', v)}
                    />
                  )}
                </div>
              )}
            </div>
          )}
        </section>
      </div>
    </aside>
  );
};
