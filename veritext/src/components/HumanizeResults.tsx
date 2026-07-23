import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { HumanizeResult } from '../types';

interface Props {
  result: HumanizeResult;
}

export function HumanizeResults({ result }: Props) {
  const [copied, setCopied] = useState(false);
  const estimatedHumanScore = Math.max(0, 100 - result.estimatedBypassScore);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.humanizedText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Estimate */}
      <div
        className="rounded-2xl border p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center gap-6"
        style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--pine-soft)' }}
      >
        <div>
          <div className="font-display text-5xl sm:text-6xl leading-none" style={{ color: 'var(--pine)' }}>
            ~{estimatedHumanScore}%
          </div>
          <div className="text-xs mt-2" style={{ color: 'var(--ink-soft)' }}>
            estimated human score after rewrite
          </div>
        </div>
        <p className="text-sm leading-relaxed sm:border-l sm:pl-6" style={{ color: 'var(--ink-soft)', borderColor: 'var(--rule)' }}>
          This is an estimate from the rewrite pass, not a guarantee. Run the text back through
          any AI checker you rely on to confirm before you rely on it.
        </p>
      </div>

      {/* Humanized text */}
      <div className="rounded-2xl border overflow-hidden" style={{ borderColor: 'var(--rule)', backgroundColor: '#FFFFFF' }}>
        <div className="flex items-center justify-between px-6 sm:px-8 pt-5">
          <h3 className="font-display text-lg" style={{ color: 'var(--ink)' }}>Rewritten text</h3>
          <button
            onClick={handleCopy}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border cursor-pointer"
            style={{ borderColor: 'var(--pine)', color: 'var(--pine)' }}
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Copied' : 'Copy'}</span>
          </button>
        </div>
        <p className="px-6 sm:px-8 py-6 leading-relaxed text-[15px] sm:text-base whitespace-pre-wrap" style={{ color: 'var(--ink)' }}>
          {result.humanizedText}
        </p>
      </div>

      {/* Key improvements */}
      {result.keyImprovements.length > 0 && (
        <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--rule)' }}>
          <h3 className="font-display text-lg mb-4" style={{ color: 'var(--ink)' }}>What changed</h3>
          <ul className="space-y-2.5">
            {result.keyImprovements.map((k, i) => (
              <li key={i} className="flex gap-3 text-sm" style={{ color: 'var(--ink-soft)' }}>
                <span className="font-mono text-xs mt-0.5" style={{ color: 'var(--gold)' }}>{String(i + 1).padStart(2, '0')}</span>
                <span>{k}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Word swaps */}
      {result.changesMade.length > 0 && (
        <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--rule)' }}>
          <h3 className="font-display text-lg mb-4" style={{ color: 'var(--ink)' }}>Word swaps</h3>
          <div className="space-y-3">
            {result.changesMade.map((c, i) => (
              <div key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="line-through" style={{ color: 'var(--ink-faint)' }}>{c.original}</span>
                <span style={{ color: 'var(--ink-faint)' }}>&rarr;</span>
                <span className="font-medium" style={{ color: 'var(--pine)' }}>{c.replacedWith}</span>
                <span className="text-xs" style={{ color: 'var(--ink-faint)' }}>({c.reason})</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}