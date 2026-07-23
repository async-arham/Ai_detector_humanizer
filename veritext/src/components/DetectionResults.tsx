import React, { useState } from 'react';
import { Wand2, ChevronDown, Loader2 } from 'lucide-react';
import { DetectionResult } from '../types';

interface Props {
  result: DetectionResult;
  onReplaceWordInText: (original: string, replacement: string) => void;
  onTriggerHumanize: () => void;
  isHumanizing: boolean;
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div>
      <div className="flex items-baseline justify-between mb-1.5">
        <span className="text-[11px] uppercase tracking-wider" style={{ color: 'var(--ink-faint)' }}>{label}</span>
        <span className="font-mono text-sm" style={{ color: 'var(--ink)' }}>{value}</span>
      </div>
      <div className="h-1.5 rounded-full overflow-hidden" style={{ backgroundColor: 'var(--paper-deep)' }}>
        <div className="h-full rounded-full animate-ink-fill" style={{ width: `${value}%`, backgroundColor: 'var(--pine)' }} />
      </div>
    </div>
  );
}

export function DetectionResults({ result, onReplaceWordInText, onTriggerHumanize, isHumanizing }: Props) {
  const [openWord, setOpenWord] = useState<string | null>(null);
  const aiHigh = result.overallAiScore >= 60;

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Verdict */}
      <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--paper-raised)' }}>
        <div className="flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-10">
          <div>
            <div className="font-display text-5xl sm:text-6xl leading-none" style={{ color: aiHigh ? 'var(--clay)' : 'var(--pine)' }}>
              {result.overallAiScore}%
            </div>
            <div className="text-xs mt-2" style={{ color: 'var(--ink-soft)' }}>
              likely AI-written &middot; {result.confidence.toLowerCase()} confidence
            </div>
          </div>

          <div className="flex-1 w-full">
            <div className="h-3 rounded-full overflow-hidden flex" style={{ backgroundColor: 'var(--paper-deep)' }}>
              <div className="h-full animate-ink-fill" style={{ width: `${result.overallAiScore}%`, backgroundColor: 'var(--clay)' }} />
              <div className="h-full animate-ink-fill" style={{ width: `${result.overallHumanScore}%`, backgroundColor: 'var(--sage)' }} />
            </div>
            <div className="flex justify-between text-[11px] mt-2" style={{ color: 'var(--ink-faint)' }}>
              <span>{result.overallAiScore}% AI</span>
              <span>{result.overallHumanScore}% human</span>
            </div>
          </div>
        </div>

        <p className="mt-6 text-sm leading-relaxed" style={{ color: 'var(--ink-soft)' }}>{result.summary}</p>
        <p className="mt-3 text-[11px]" style={{ color: 'var(--ink-faint)' }}>
          Estimate from a single language model's linguistic analysis, not a calibrated statistical
          classifier. Treat it as a directional signal, not a forensic measurement.
        </p>

        {aiHigh && (
          <button
            onClick={onTriggerHumanize}
            disabled={isHumanizing}
            className="mt-5 flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
            style={{ backgroundColor: 'var(--pine)' }}
          >
            {isHumanizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            <span>Humanize this text</span>
          </button>
        )}
      </div>

      {/* Metrics */}
      <div className="rounded-2xl border p-6 sm:p-8 grid grid-cols-1 sm:grid-cols-3 gap-6" style={{ borderColor: 'var(--rule)' }}>
        <Metric label="Perplexity" value={result.perplexity} />
        <Metric label="Burstiness" value={result.burstiness} />
        <Metric label="Formality" value={result.formality} />
      </div>

      {/* Flagged words */}
      {result.flaggedWords.length > 0 && (
        <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--rule)' }}>
          <h3 className="font-display text-lg mb-4" style={{ color: 'var(--ink)' }}>
            Flagged words <span className="text-sm font-normal" style={{ color: 'var(--ink-faint)' }}>({result.aiTriggersCount})</span>
          </h3>
          <div className="flex flex-wrap gap-2">
            {result.flaggedWords.map((w, i) => {
              const key = `${w.word}-${i}`;
              const open = openWord === key;
              return (
                <div key={key} className="relative">
                  <button
                    onClick={() => setOpenWord(open ? null : key)}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer"
                    style={{ borderColor: 'var(--gold)', backgroundColor: 'var(--gold-soft)', color: 'var(--ink)' }}
                  >
                    <span>{w.word}</span>
                    <ChevronDown className="w-3 h-3" />
                  </button>

                  {open && (
                    <div
                      className="absolute z-10 top-full left-0 mt-2 w-64 rounded-xl border p-4 shadow-lg animate-fade-in"
                      style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--paper)' }}
                    >
                      <p className="text-xs mb-3" style={{ color: 'var(--ink-soft)' }}>{w.reason}</p>
                      <div className="space-y-1.5">
                        {w.alternatives.map((alt, j) => (
                          <button
                            key={j}
                            onClick={() => { onReplaceWordInText(w.word, alt); setOpenWord(null); }}
                            className="block w-full text-left text-xs px-2.5 py-1.5 rounded-lg border cursor-pointer hover:opacity-80"
                            style={{ borderColor: 'var(--rule)', color: 'var(--pine)' }}
                          >
                            {alt}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Flagged sentences */}
      {result.flaggedSentences.length > 0 && (
        <div className="rounded-2xl border p-6 sm:p-8" style={{ borderColor: 'var(--rule)' }}>
          <h3 className="font-display text-lg mb-4" style={{ color: 'var(--ink)' }}>Flagged sentences</h3>
          <div className="space-y-4">
            {result.flaggedSentences.map((s, i) => (
              <div key={i} className="pl-4 border-l-2" style={{ borderColor: s.aiScore >= 60 ? 'var(--clay)' : 'var(--gold)' }}>
                <p className="text-sm leading-relaxed" style={{ color: 'var(--ink)' }}>&ldquo;{s.sentence}&rdquo;</p>
                <p className="text-xs mt-1.5" style={{ color: 'var(--ink-faint)' }}>{s.reason} &middot; {s.aiScore}% AI</p>
              </div>
            ))}
          </div>
        </div>
      )}

      
    </div>
  );
}