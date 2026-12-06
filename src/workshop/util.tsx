import { useEffect, useState } from 'react';
import type { EventSource } from '../content/loader';

/** State that survives page reloads (the dev server reloads when content changes). */
export function useStored<T>(key: string, initial: T, merge?: (stored: T) => T): [T, (v: T | ((prev: T) => T)) => void] {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(`opl-workshop:${key}`);
      if (raw !== null) {
        const parsed = JSON.parse(raw) as T;
        return merge ? merge(parsed) : parsed;
      }
    } catch {
      // Corrupt or unavailable storage: start fresh.
    }
    return initial;
  });
  useEffect(() => {
    try {
      localStorage.setItem(`opl-workshop:${key}`, JSON.stringify(value));
    } catch {
      // Storage full or blocked; the Workshop still works, it just won't remember.
    }
  }, [key, value]);
  return [value, setValue];
}

/** "./events/flevance.md" → "src/content/events/flevance.md" */
export function projectPath(file: string): string {
  return `src/content/${file.replace(/^\.\//, '')}`;
}

/**
 * A file:line link that opens the file in your editor, through the Vite dev
 * server's built-in /__open-in-editor endpoint (it detects VS Code).
 */
export function SourceLink({ source, line, className = '' }: { source: EventSource | { file: string }; line?: number; className?: string }) {
  const ln = line ?? ('line' in source ? source.line : undefined);
  const path = projectPath(source.file);
  const label = `${path.replace('src/content/', '')}${ln ? `:${ln}` : ''}`;
  return (
    <button
      type="button"
      title="Open in your editor"
      className={`font-mono text-xs text-sea underline decoration-dotted hover:text-blood ${className}`}
      onClick={() => void fetch(`/__open-in-editor?file=${encodeURIComponent(`${path}${ln ? `:${ln}` : ''}`)}`)}
    >
      {label}
    </button>
  );
}

export function Pass({ ok }: { ok: boolean }) {
  return (
    <span className={`inline-block w-4 font-bold ${ok ? 'text-moss' : 'text-blood'}`} aria-label={ok ? 'passes' : 'fails'}>
      {ok ? '✓' : '✗'}
    </span>
  );
}

export function Badge({ children, tone = 'plain' }: { children: React.ReactNode; tone?: 'plain' | 'story' | 'bad' | 'good' }) {
  const colors = {
    plain: 'border-ink/30 text-ink-soft',
    story: 'border-straw bg-straw/20 text-ink',
    bad: 'border-blood/50 text-blood',
    good: 'border-moss/50 text-moss',
  }[tone];
  return <span className={`rounded border px-1.5 py-0.5 text-[11px] font-semibold ${colors}`}>{children}</span>;
}
