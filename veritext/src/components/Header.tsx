import React from 'react';
import { Feather } from 'lucide-react';

export function Header() {
  return (
    <header className="border-b" style={{ borderColor: 'var(--rule)' }}>
      <div className="max-w-4xl mx-auto px-5 sm:px-8 py-6 flex items-center gap-3">
        <div
          className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
          style={{ backgroundColor: 'var(--pine)' }}
        >
          <Feather className="w-5 h-5" style={{ color: 'var(--paper)' }} strokeWidth={1.75} />
        </div>
        <div className="min-w-0">
          <h1 className="font-display text-xl sm:text-2xl tracking-tight leading-none" style={{ color: 'var(--ink)' }}>
            VeriText
          </h1>
          <p className="text-xs sm:text-[13px] mt-1" style={{ color: 'var(--ink-soft)' }}>
            Read for AI patterns. Rewrite for a human voice.
          </p>
        </div>
      </div>
    </header>
  );
}
