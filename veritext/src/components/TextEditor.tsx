import React, { useMemo } from 'react';
import { Search, Wand2, Loader2, ChevronDown } from 'lucide-react';
import { ToneType, HumanizeIntensity, ReadabilityLevel } from '../types';

const MAX_WORDS = 1500;

interface Props {
  text: string;
  onChangeText: (t: string) => void;
  onAnalyze: () => void;
  onHumanize: () => void;
  isAnalyzing: boolean;
  isHumanizing: boolean;
  tone: ToneType;
  onChangeTone: (t: ToneType) => void;
  intensity: HumanizeIntensity;
  onChangeIntensity: (i: HumanizeIntensity) => void;
  readability: ReadabilityLevel;
  onChangeReadability: (r: ReadabilityLevel) => void;
}

const TONE_LABELS: Record<ToneType, string> = {
  natural_academic: 'Natural academic',
  casual_conversational: 'Casual',
  creative_storytelling: 'Storytelling',
  professional_business: 'Business',
  simple_direct: 'Simple & direct',
};

const INTENSITY_LABELS: Record<HumanizeIntensity, string> = {
  subtle: 'Light polish',
  balanced: 'Balanced',
  maximum: 'Full rewrite',
};

const READABILITY_LABELS: Record<ReadabilityLevel, string> = {
  high_school: 'High school',
  college: 'College',
  general: 'General',
};

export function TextEditor({
  text,
  onChangeText,
  onAnalyze,
  onHumanize,
  isAnalyzing,
  isHumanizing,
  tone,
  onChangeTone,
  intensity,
  onChangeIntensity,
  readability,
  onChangeReadability,
}: Props) {
  const wordCount = useMemo(
    () => (text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0),
    [text]
  );
  const overLimit = wordCount > MAX_WORDS;
  const fillRatio = Math.min(1, wordCount / MAX_WORDS);
  const readMinutes = Math.max(1, Math.round(wordCount / 200));
  const busy = isAnalyzing || isHumanizing;

  const fillColor = overLimit
    ? 'var(--clay)'
    : fillRatio > 0.85
    ? 'var(--gold)'
    : 'var(--pine)';

  return (
    <section className="grid grid-cols-1 lg:grid-cols-[1fr_180px] gap-5">
      {/* Manuscript */}
      <div
        className="rounded-2xl border overflow-hidden"
        
      >
        <textarea
          value={text}
          onChange={(e) => onChangeText(e.target.value)}
          placeholder="Paste or write your text here. Up to 1,500 words."
          className="w-full h-72 sm:h-80 resize-none bg-transparent px-5 sm:px-7 py-6 outline-none custom-scrollbar leading-relaxed text-[15px] sm:text-base"
          style={{ color: 'var(--ink)' }}
        />

        <div
          className="flex flex-wrap items-center gap-3 px-5 sm:px-7 py-4 border-t"
          style={{ borderColor: 'var(--rule)' }}
        >
          <div className="select-wrap">
            <select
              value={tone}
              onChange={(e) => onChangeTone(e.target.value as ToneType)}
              className="select-premium"
              aria-label="Tone"
            >
              {Object.entries(TONE_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <ChevronDown className="select-arrow w-3.5 h-3.5" strokeWidth={2} />
          </div>

          <div className="select-wrap">
            <select
              value={intensity}
              onChange={(e) => onChangeIntensity(e.target.value as HumanizeIntensity)}
              className="select-premium"
              aria-label="Humanize intensity"
            >
              {Object.entries(INTENSITY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <ChevronDown className="select-arrow w-3.5 h-3.5" strokeWidth={2} />
          </div>

          <div className="select-wrap">
            <select
              value={readability}
              onChange={(e) => onChangeReadability(e.target.value as ReadabilityLevel)}
              className="select-premium"
              aria-label="Target readability"
            >
              {Object.entries(READABILITY_LABELS).map(([v, l]) => (
                <option key={v} value={v}>{l}</option>
              ))}
            </select>
            <ChevronDown className="select-arrow w-3.5 h-3.5" strokeWidth={2} />
          </div>

          <div className="flex-1" />

          <button
            onClick={onAnalyze}
            disabled={!text.trim() || overLimit || busy}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            style={{ borderColor: 'var(--pine)', color: 'var(--pine)' }}
          >
            {isAnalyzing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Search className="w-3.5 h-3.5" />}
            <span>Check for AI</span>
          </button>

          <button
            onClick={onHumanize}
            disabled={!text.trim() || overLimit || busy}
            className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold text-white transition-opacity disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            style={{ backgroundColor: 'var(--pine)' }}
          >
            {isHumanizing ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
            <span>Humanize</span>
          </button>
        </div>
      </div>

      {/* The margin: word ledger */}
      <aside
        className="rounded-2xl border px-5 py-5 flex lg:flex-col gap-5 lg:gap-6 items-center lg:items-stretch"
        style={{ borderColor: 'var(--rule)', backgroundColor: 'var(--paper-raised)' }}
      >
        <div className="flex-1 lg:flex-none">
          <div className="font-mono text-2xl sm:text-3xl" style={{ color: overLimit ? 'var(--clay)' : 'var(--ink)' }}>
            {wordCount}
            <span className="text-sm" style={{ color: 'var(--ink-faint)' }}> / {MAX_WORDS}</span>
          </div>
          <div className="text-[11px] uppercase tracking-wider mt-0.5" style={{ color: 'var(--ink-faint)' }}>
            words
          </div>
          <div className="h-1.5 rounded-full mt-3 overflow-hidden" style={{ backgroundColor: 'var(--paper-deep)' }}>
            <div
              key={wordCount}
              className="h-full rounded-full animate-ink-fill"
              style={{ width: `${fillRatio * 100}%`, backgroundColor: fillColor }}
            />
          </div>
          {overLimit && (
            <p className="text-[11px] mt-2" style={{ color: 'var(--clay)' }}>
              Trim {wordCount - MAX_WORDS} words to continue.
            </p>
          )}
        </div>

        <div className="hidden lg:block h-px" style={{ backgroundColor: 'var(--rule)' }} />

        <div>
          <div className="font-mono text-2xl sm:text-3xl" style={{ color: 'var(--ink)' }}>
            ~{readMinutes}
            <span className="text-sm" style={{ color: 'var(--ink-faint)' }}> min</span>
          </div>
          <div className="text-[11px] uppercase tracking-wider mt-0.5" style={{ color: 'var(--ink-faint)' }}>
            estimated read
          </div>
        </div>
      </aside>
    </section>
  );
}