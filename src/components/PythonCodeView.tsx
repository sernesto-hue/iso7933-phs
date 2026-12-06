import React, { useMemo, useState } from 'react';
import { Check, Copy, Download, FileCode2 } from 'lucide-react';
import { PHSParams } from '../lib/iso7933';
import {
  generateFullPythonProgram,
  generateJupyterNotebookJson,
  generateQuickPythonScript,
} from '../lib/pythonGenerator';

interface PythonCodeViewProps {
  params: PHSParams;
  onDownloadPy: () => void;
}

const PY_KEYWORDS = new Set([
  'from',
  'import',
  'def',
  'class',
  'return',
  'if',
  'elif',
  'else',
  'for',
  'in',
  'while',
  'try',
  'except',
  'raise',
  'not',
  'and',
  'or',
  'is',
  'None',
  'True',
  'False',
  'as',
  'break',
]);

function renderPythonLine(line: string): React.ReactNode {
  const trimmed = line.trimStart();
  if (trimmed.startsWith('#')) {
    return <span className="text-slate-400 italic">{line}</span>;
  }

  // Sépare le commentaire de fin de ligne hors chaînes simples/doubles
  let commentIdx = -1;
  let inQuote: string | null = null;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuote) {
      if (ch === '\\') {
        i++;
      } else if (ch === inQuote) {
        inQuote = null;
      }
    } else if (ch === '"' || ch === "'") {
      inQuote = ch;
    } else if (ch === '#') {
      commentIdx = i;
      break;
    }
  }

  const codePart = commentIdx >= 0 ? line.slice(0, commentIdx) : line;
  const commentPart = commentIdx >= 0 ? line.slice(commentIdx) : '';

  const tokenRegex =
    /("""|'''|f?"(?:\\.|[^"\\])*"|f?'(?:\\.|[^'\\])*'|@\w+|\b\d+(?:\.\d+)?(?:e[+-]?\d+)?\b|\b[A-Za-z_]\w*\b)/g;

  const nodes: React.ReactNode[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  let k = 0;

  while ((match = tokenRegex.exec(codePart)) !== null) {
    if (match.index > lastIndex) {
      nodes.push(codePart.slice(lastIndex, match.index));
    }
    const token = match[0];
    if (token.startsWith('"') || token.startsWith("'") || token.startsWith('f"') || token.startsWith("f'")) {
      nodes.push(
        <span key={k++} className="text-emerald-300">
          {token}
        </span>
      );
    } else if (token.startsWith('@')) {
      nodes.push(
        <span key={k++} className="text-amber-300">
          {token}
        </span>
      );
    } else if (/^\d/.test(token)) {
      nodes.push(
        <span key={k++} className="text-sky-300">
          {token}
        </span>
      );
    } else if (PY_KEYWORDS.has(token)) {
      nodes.push(
        <span key={k++} className="text-blue-400 font-medium">
          {token}
        </span>
      );
    } else {
      nodes.push(token);
    }
    lastIndex = match.index + token.length;
  }

  if (lastIndex < codePart.length) {
    nodes.push(codePart.slice(lastIndex));
  }
  if (commentPart) {
    nodes.push(
      <span key="cmt" className="text-slate-400 italic">
        {commentPart}
      </span>
    );
  }

  return nodes;
}

export const PythonCodeView: React.FC<PythonCodeViewProps> = ({
  params,
  onDownloadPy,
}) => {
  const [mode, setMode] = useState<'full' | 'quick'>('full');
  const [copied, setCopied] = useState(false);

  const code = useMemo(
    () =>
      mode === 'full'
        ? generateFullPythonProgram(params)
        : generateQuickPythonScript(params),
    [mode, params]
  );

  const lines = useMemo(() => code.split('\n'), [code]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback textarea si l'API clipboard est restreinte en iframe
      const ta = document.createElement('textarea');
      ta.value = code;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadIpynb = () => {
    const content = generateJupyterNotebookJson(params);
    const blob = new Blob([content], { type: 'application/x-ipynb+json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'iso7933_sudation_requise.ipynb';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Barre d'actions et sélecteur de format */}
      <div className="bg-white border border-slate-200 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Programme Python 3 standardisé — ISO 7933:2023 &amp; ISO 7726
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Synchronisé en temps réel avec les paramètres de la barre latérale · Sans dépendance externe pour le calcul (<code className="font-mono text-slate-700">math</code>, <code className="font-mono text-slate-700">dataclasses</code>) · Matplotlib optionnel.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setMode('full')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                mode === 'full'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Programme complet ({generateFullPythonProgram(params).split('\n').length} lignes)
            </button>
            <button
              type="button"
              onClick={() => setMode('quick')}
              className={`px-3 py-1 text-xs font-medium rounded-sm transition-colors cursor-pointer ${
                mode === 'quick'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Script d&apos;appel rapide
            </button>
          </div>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5 text-emerald-600" />
                Copié
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                Copier
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onDownloadPy}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium bg-blue-600 text-white hover:bg-blue-700 transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            iso7933_sudation_requise.py
          </button>

          <button
            type="button"
            onClick={handleDownloadIpynb}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-medium border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            <FileCode2 className="w-3.5 h-3.5" />
            Exporter .ipynb (Colab)
          </button>
        </div>
      </div>

      {/* Visionneuse de code Python */}
      <div className="bg-[#0B1120] border border-slate-800 rounded-md overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-800 flex items-center justify-between text-xs font-mono text-slate-400">
          <span>
            {mode === 'full' ? 'iso7933_sudation_requise.py' : 'exemple_appel_iso7933.py'}
          </span>
          <span>
            Python 3.10+ · PEP 8 · {lines.length} lignes
          </span>
        </div>

        <div className="overflow-x-auto max-h-[680px] overflow-y-auto py-3">
          <table className="w-full border-collapse font-mono text-[12.5px] leading-5">
            <tbody>
              {lines.map((line, idx) => (
                <tr key={idx} className="hover:bg-slate-800/40">
                  <td className="select-none text-right pr-4 pl-4 text-slate-600 tabular-nums w-12 align-top">
                    {idx + 1}
                  </td>
                  <td className="pr-5 text-slate-100 whitespace-pre">
                    {line.length === 0 ? ' ' : renderPythonLine(line)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Instructions d'exécution concises */}
      <div className="bg-white border border-slate-200 rounded-md px-4 py-3 text-xs text-slate-600 flex flex-wrap items-center justify-between gap-2">
        <span>
          Exécution locale :{' '}
          <code className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
            python3 iso7933_sudation_requise.py
          </code>
        </span>
        <span className="text-slate-500">
          Pour le mode interactif en console, remplacez <code className="font-mono text-slate-700">ParametresPHS()</code> par <code className="font-mono text-slate-700">saisir_parametres_cli()</code> dans le bloc <code className="font-mono text-slate-700">__main__</code>.
        </span>
      </div>
    </div>
  );
};
