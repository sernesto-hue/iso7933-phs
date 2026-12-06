import { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { ControlSidebar } from './components/ControlSidebar';
import { SimulatorView } from './components/SimulatorView';
import { PythonCodeView } from './components/PythonCodeView';
import { FormulasView } from './components/FormulasView';
import { AuditView } from './components/AuditView';
import { computeISO7933, DEFAULT_PARAMS, PHSParams } from './lib/iso7933';
import { generateFullPythonProgram } from './lib/pythonGenerator';

type ActiveTab = 'simulator' | 'python' | 'formulas' | 'audit';

export default function App() {
  const [params, setParams] = useState<PHSParams>(() => ({ ...DEFAULT_PARAMS }));
  const [activeTab, setActiveTab] = useState<ActiveTab>('simulator');

  const result = useMemo(() => computeISO7933(params), [params]);

  const handleDownloadPy = () => {
    const code = generateFullPythonProgram(params);
    const blob = new Blob([code], { type: 'text/x-python;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iso7933_sudation_requise.py';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'simulator', label: 'Simulateur' },
    { id: 'python', label: 'Code Python' },
    { id: 'formulas', label: 'Formules' },
    { id: 'audit', label: 'Audit Essai' },
  ];

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-[#0F172A] flex flex-col">
      {/* Barre supérieure 3 zones strictes (séparées par gap-8, une seule ligne) */}
      <header className="sticky top-0 z-30 h-14 bg-white border-b border-slate-200 px-5 flex items-center justify-between gap-8">
        {/* Zone 1 : Marque seule */}
        <span className="font-mono text-sm font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          ISO 7933 · PHS
        </span>

        {/* Zone 2 : Navigation principale (4 liens, sans retour à la ligne) */}
        <nav aria-label="Navigation principale" className="flex items-center gap-6 overflow-x-auto">
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`h-14 inline-flex items-center text-[13px] font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors cursor-pointer ${
                  isActive
                    ? 'border-blue-600 text-slate-900'
                    : 'border-transparent text-slate-500 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3 : Action primaire unique */}
        <button
          type="button"
          onClick={handleDownloadPy}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          Télécharger .py
        </button>
      </header>

      {/* Mise en page asymétrique : panneau paramètres fixe + espace de travail */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <ControlSidebar params={params} result={result} onChange={setParams} />

        <main className="flex-1 min-w-0 p-5 lg:p-6 max-w-[1440px]">
          {activeTab === 'simulator' && (
            <SimulatorView params={params} result={result} />
          )}
          {activeTab === 'python' && (
            <PythonCodeView params={params} onDownloadPy={handleDownloadPy} />
          )}
          {activeTab === 'formulas' && (
            <FormulasView params={params} result={result} />
          )}
          {activeTab === 'audit' && (
            <AuditView params={params} result={result} />
          )}
        </main>
      </div>
    </div>
  );
}
