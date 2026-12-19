'use client';

import { useState, type PointerEvent, type RefObject } from 'react';
import {
  COMMON_JAPANESE_WORDS,
  KANA_KEYS,
  applyDakuten,
  deleteBeforeCursor,
  insertTextAt,
  type EditResult,
} from '@/lib/kana';

type KeyboardTab = 'hiragana' | 'katakana' | 'words';

const keyButtonClass =
  'flex min-h-8 min-w-0 items-center justify-center rounded-lg border border-line bg-white px-1.5 text-base font-bold text-ink transition hover:border-vermilion/50 hover:bg-cream hover:text-vermilion disabled:opacity-40';

function keepInputFocus(e: PointerEvent<HTMLButtonElement>) {
  e.preventDefault();
}

export function KanaKeyboard({
  value,
  inputRef,
  onChange,
  onClose,
  disabled = false,
}: {
  value: string;
  inputRef: RefObject<HTMLInputElement | null>;
  onChange: (value: string) => void;
  onClose: () => void;
  disabled?: boolean;
}) {
  const [tab, setTab] = useState<KeyboardTab>('hiragana');

  function commit(result: EditResult) {
    onChange(result.value);
    requestAnimationFrame(() => {
      const input = inputRef.current;
      if (!input) return;
      input.setSelectionRange(result.caret, result.caret);
    });
  }

  function selection() {
    const input = inputRef.current;
    const fallback = value.length;
    const start = input?.selectionStart ?? fallback;
    const end = input?.selectionEnd ?? start;
    return { start, end };
  }

  function insert(text: string) {
    const { start, end } = selection();
    commit(insertTextAt(value, start, end, text));
  }

  function transform(mark: '゛' | '゜') {
    const { end } = selection();
    commit(applyDakuten(value, end, mark));
  }

  function backspace() {
    const { start, end } = selection();
    commit(deleteBeforeCursor(value, start, end));
  }

  const tabs: { id: KeyboardTab; label: string; aria: string }[] = [
    { id: 'hiragana', label: 'ひら', aria: 'Hiragana keys' },
    { id: 'katakana', label: 'カタ', aria: 'Katakana keys' },
    { id: 'words', label: 'Words', aria: 'Common Japanese words' },
  ];

  return (
    <div className="mb-3 flex max-h-[340px] flex-col overflow-hidden rounded-2xl border border-line bg-white p-3 shadow-sm">
      <div className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-vermilion text-sm font-extrabold text-white" lang="ja">
            あ
          </span>
          <span className="text-xs font-bold uppercase tracking-wide text-ink-soft">
            Japanese keyboard
          </span>
        </div>
        <div className="flex items-center gap-1">
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-cream p-1">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                aria-pressed={tab === t.id}
                aria-label={t.aria}
                className={`rounded-lg px-2 py-1 text-[11px] font-extrabold transition ${
                  tab === t.id ? 'bg-white text-vermilion shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Japanese keyboard"
            className="rounded-lg px-2 py-1 text-lg font-bold leading-none text-ink-soft transition hover:bg-cream hover:text-ink"
          >
            ×
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain pb-1">
        {tab === 'words' ? (
          <div className="flex flex-wrap gap-1.5">
            {COMMON_JAPANESE_WORDS.map((word) => (
              <button
                key={word}
                type="button"
                disabled={disabled}
                onPointerDown={keepInputFocus}
                onClick={() => insert(word)}
                className="rounded-lg border border-line bg-white px-2 py-1.5 text-sm font-bold text-ink transition hover:border-vermilion/50 hover:bg-cream hover:text-vermilion disabled:opacity-40"
                aria-label={`Insert ${word}`}
                lang="ja"
              >
                {word}
              </button>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-5 gap-1 sm:grid-cols-10">
            {KANA_KEYS[tab].map((key) => (
              <button
                key={key}
                type="button"
                disabled={disabled}
                onPointerDown={keepInputFocus}
                onClick={() => insert(key)}
                className={keyButtonClass}
                aria-label={`Insert ${key}`}
                lang="ja"
              >
                {key}
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="mt-2 flex shrink-0 flex-wrap items-center gap-1.5 border-t border-line pt-2">
        {['、', '。', '！', '？'].map((mark) => (
          <button
            key={mark}
            type="button"
            disabled={disabled}
            onPointerDown={keepInputFocus}
            onClick={() => insert(mark)}
            className={keyButtonClass}
            aria-label={`Insert ${mark}`}
            lang="ja"
          >
            {mark}
          </button>
        ))}
        <button
          type="button"
          disabled={disabled}
          onPointerDown={keepInputFocus}
          onClick={() => insert(' ')}
          className="min-h-8 rounded-lg border border-line bg-white px-3 text-xs font-extrabold text-ink-soft transition hover:border-vermilion/50 hover:text-vermilion disabled:opacity-40"
        >
          Space
        </button>
        <button
          type="button"
          disabled={disabled}
          onPointerDown={keepInputFocus}
          onClick={() => transform('゛')}
          title="Make the previous kana voiced: か → が"
          className={keyButtonClass}
          aria-label="Apply dakuten to previous kana"
          lang="ja"
        >
          ゛
        </button>
        <button
          type="button"
          disabled={disabled}
          onPointerDown={keepInputFocus}
          onClick={() => transform('゜')}
          title="Make the previous h-row kana p-sound: は → ぱ"
          className={keyButtonClass}
          aria-label="Apply handakuten to previous kana"
          lang="ja"
        >
          ゜
        </button>
        <button
          type="button"
          disabled={disabled}
          onPointerDown={keepInputFocus}
          onClick={backspace}
          className="min-h-8 rounded-lg border border-line bg-white px-3 text-sm font-extrabold text-ink-soft transition hover:border-vermilion/50 hover:text-vermilion disabled:opacity-40"
          aria-label="Delete previous character"
        >
          ⌫
        </button>
        <span className="ml-auto hidden text-[11px] font-semibold text-ink-soft sm:inline">
          Tap <span lang="ja">゛</span> after a kana to voice it: <span lang="ja">か → が</span>
        </span>
      </div>
    </div>
  );
}
