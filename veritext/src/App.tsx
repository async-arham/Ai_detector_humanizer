import React, { useState } from 'react';
import { Header } from './components/Header';
import { TextEditor } from './components/TextEditor';
import { DetectionResults } from './components/DetectionResults';
import { HumanizeResults } from './components/HumanizeResults';
import {
  ToneType,
  HumanizeIntensity,
  ReadabilityLevel,
  DetectionResult,
  HumanizeResult,
} from './types';
import { FileText, Search, Sparkles } from 'lucide-react';

const MAX_WORDS = 1500;

export default function App() {
  const [text, setText] = useState<string>('');

  const [tone, setTone] = useState<ToneType>('natural_academic');
  const [intensity, setIntensity] = useState<HumanizeIntensity>('balanced');
  const [readability, setReadability] = useState<ReadabilityLevel>('general');

  const [detectionResult, setDetectionResult] = useState<DetectionResult | null>(null);
  const [humanizeResult, setHumanizeResult] = useState<HumanizeResult | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isHumanizing, setIsHumanizing] = useState(false);

  const [activeTab, setActiveTab] = useState<'editor' | 'detection' | 'humanize'>('editor');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const wordCount = text.trim() ? text.trim().split(/\s+/).filter(Boolean).length : 0;

  const handleAnalyze = async () => {
    if (!text.trim() || wordCount > MAX_WORDS) return;
    setIsAnalyzing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/detect', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Analysis failed' }));
        throw new Error(errorData.error || 'Server error during detection.');
      }

      const data: DetectionResult = await response.json();
      setDetectionResult(data);
      setActiveTab('detection');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to detect AI probability.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleHumanize = async () => {
    if (!text.trim() || wordCount > MAX_WORDS) return;
    setIsHumanizing(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/humanize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          tone,
          intensity,
          targetReadability: readability,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Humanization failed' }));
        throw new Error(errorData.error || 'Server error during humanization.');
      }

      const data: HumanizeResult = await response.json();
      setHumanizeResult(data);
      setActiveTab('humanize');
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to humanize text.');
    } finally {
      setIsHumanizing(false);
    }
  };

  const handleReplaceWordInText = (originalWord: string, replacementWord: string) => {
    if (!text) return;
    const regex = new RegExp(`\\b${originalWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i');
    setText(text.replace(regex, replacementWord));
  };

  return (
    <div className="min-h-screen flex flex-col font-sans" style={{ backgroundColor: 'var(--paper)', color: 'var(--ink)' }}>
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-5 sm:px-8 py-8 space-y-6">
        {errorMessage && (
          <div
            className="p-4 rounded-2xl text-sm flex items-center justify-between gap-4 animate-fade-in border"
            style={{ backgroundColor: 'var(--clay-soft)', borderColor: 'var(--clay)', color: 'var(--ink)' }}
          >
            <span>{errorMessage}</span>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-xs font-semibold underline cursor-pointer shrink-0"
              style={{ color: 'var(--clay)' }}
            >
              Dismiss
            </button>
          </div>
        )}

        <nav className="flex items-center gap-2 border-b pb-3" style={{ borderColor: 'var(--rule)' }}>
          <TabButton active={activeTab === 'editor'} onClick={() => setActiveTab('editor')} icon={<FileText className="w-4 h-4" />} label="Write" />
          <TabButton
            active={activeTab === 'detection'}
            onClick={() => setActiveTab('detection')}
            disabled={!detectionResult}
            icon={<Search className="w-4 h-4" />}
            label="Detection"
            badge={detectionResult ? `${detectionResult.overallAiScore}%` : undefined}
          />
          <TabButton
            active={activeTab === 'humanize'}
            onClick={() => setActiveTab('humanize')}
            disabled={!humanizeResult}
            icon={<Sparkles className="w-4 h-4" />}
            label="Rewrite"
          />
        </nav>

        {activeTab === 'editor' && (
          <TextEditor
            text={text}
            onChangeText={setText}
            onAnalyze={handleAnalyze}
            onHumanize={handleHumanize}
            isAnalyzing={isAnalyzing}
            isHumanizing={isHumanizing}
            tone={tone}
            onChangeTone={setTone}
            intensity={intensity}
            onChangeIntensity={setIntensity}
            readability={readability}
            onChangeReadability={setReadability}
          />
        )}

        {activeTab === 'detection' && detectionResult && (
          <DetectionResults
            result={detectionResult}
            onReplaceWordInText={handleReplaceWordInText}
            onTriggerHumanize={handleHumanize}
            isHumanizing={isHumanizing}
          />
        )}

        {activeTab === 'humanize' && humanizeResult && (
          <HumanizeResults result={humanizeResult} />
        )}
      </main>

      <footer className="py-6 border-t text-xs" style={{ borderColor: 'var(--rule)', color: 'var(--ink-faint)' }}>
        <div className="max-w-4xl mx-auto px-5 sm:px-8">
          VeriText &middot; up to {MAX_WORDS} words per check
        </div>
      </footer>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  disabled,
  icon,
  label,
  badge,
}: {
  active: boolean;
  onClick: () => void;
  disabled?: boolean;
  icon: React.ReactNode;
  label: string;
  badge?: string;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
      style={
        active
          ? { backgroundColor: 'var(--pine)', color: 'var(--paper)' }
          : { color: 'var(--ink-soft)' }
      }
    >
      {icon}
      <span>{label}</span>
      {badge && (
        <span
          className="text-[10px] font-mono px-1.5 py-0.5 rounded-full"
          style={{ backgroundColor: 'var(--paper)', color: 'var(--ink)' }}
        >
          {badge}
        </span>
      )}
    </button>
  );
}
