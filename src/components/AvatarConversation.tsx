'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AVATAR_OPENING,
  DEFAULT_AVATAR_SUGGESTIONS,
  interpretAvatarInput,
  type AvatarLine,
} from '@/lib/avatar';
import {
  listenJapanese,
  speechRecognitionSupported,
  type SpeechError,
} from '@/lib/speech';
import { primeSpeech, speakJapaneseNaturally, stopSpeaking } from '@/lib/speak';
import { AoiAvatar, type AvatarMode } from './AoiAvatar';
import { IconArrowRight, IconMic, IconRefresh, IconVolume } from './icons';

interface ChatMessage {
  id: number;
  speaker: 'avatar' | 'user';
  text?: string;
  line?: AvatarLine;
}

const ERROR_LABEL: Record<SpeechError, string> = {
  unsupported: 'Speech recognition needs Chrome or Edge.',
  denied: 'Microphone access is blocked. You can still type below.',
  'no-speech': 'No speech heard — try again.',
  network: 'Speech service unavailable. You can still type below.',
  aborted: 'Listening cancelled.',
  error: 'Something went wrong. You can still type below.',
};

const MODE_LABEL: Record<AvatarMode, string> = {
  idle: 'Ready',
  speaking: 'Speaking',
  listening: 'Listening',
  thinking: 'Thinking',
};

export function AvatarConversation() {
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, speaker: 'avatar', line: AVATAR_OPENING },
  ]);
  const [mode, setMode] = useState<AvatarMode>('idle');
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [suggestions, setSuggestions] = useState(DEFAULT_AVATAR_SUGGESTIONS);
  const [lastAvatarLine, setLastAvatarLine] = useState<AvatarLine>(AVATAR_OPENING);
  const [turnCount, setTurnCount] = useState(0);
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setSupported(speechRecognitionSupported()));
    return () => cancelAnimationFrame(raf);
  }, []);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, mode]);

  useEffect(
    () => () => {
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      stopSpeaking();
    },
    [],
  );

  const speakLine = useCallback(async (line: AvatarLine) => {
    setLastAvatarLine(line);
    setMode('speaking');
    await speakJapaneseNaturally(line.kana);
    setMode((m) => (m === 'speaking' ? 'idle' : m));
  }, []);

  const respondTo = useCallback(
    (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;
      stopSpeaking();
      setError(null);
      setMessages((prev) => [...prev, { id: nextId.current++, speaker: 'user', text }]);
      setMode('thinking');

      const interpretation = interpretAvatarInput(text, turnCount);
      setTurnCount((n) => n + 1);

      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        const line =
          interpretation.intent === 'repeat' && lastAvatarLine
            ? lastAvatarLine
            : interpretation.reply;
        setMessages((prev) => [...prev, { id: nextId.current++, speaker: 'avatar', line }]);
        setSuggestions(interpretation.suggestions);
        void speakLine(line);
      }, 450);
    },
    [lastAvatarLine, speakLine, turnCount],
  );

  async function handleMic() {
    if (mode === 'listening' || mode === 'thinking') return;
    primeSpeech();
    stopSpeaking();
    setError(null);
    setMode('listening');
    try {
      const res = await listenJapanese(10000);
      setMode('idle');
      respondTo(res.transcript);
    } catch (err) {
      setMode('idle');
      setError(ERROR_LABEL[(err as SpeechError) ?? 'error']);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = input;
    setInput('');
    primeSpeech();
    respondTo(text);
  }

  function replay() {
    primeSpeech();
    void speakLine(lastAvatarLine);
  }

  function resetConversation() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopSpeaking();
    setMessages([{ id: 0, speaker: 'avatar', line: AVATAR_OPENING }]);
    setSuggestions(DEFAULT_AVATAR_SUGGESTIONS);
    setLastAvatarLine(AVATAR_OPENING);
    setTurnCount(0);
    setError(null);
    setMode('idle');
  }

  const busy = mode === 'listening' || mode === 'thinking';

  return (
    <section className="card overflow-hidden">
      <div className="flex flex-col gap-4 border-b border-line bg-cream/60 p-5 sm:flex-row sm:items-center">
        <AoiAvatar mode={mode} />
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-vermilion">
            Conversation avatar
          </p>
          <h2 className="mt-1 text-2xl font-extrabold">Aoi — your Japanese partner</h2>
          <p className="mt-1 text-sm text-ink-soft">
            Speak or type simple Japanese. Aoi answers aloud with beginner-friendly travel
            conversation. Chrome or Edge is needed for microphone recognition.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span
              className={`chip ${
                mode === 'listening'
                  ? 'border-vermilion/40 bg-vermilion/10 text-vermilion'
                  : mode === 'speaking'
                    ? 'border-matcha/40 bg-matcha/10 text-matcha'
                    : ''
              }`}
            >
              {MODE_LABEL[mode]}
            </span>
            <button onClick={replay} className="btn-ghost px-3 py-1.5 text-xs" type="button">
              <IconVolume width={14} height={14} /> Replay Aoi
            </button>
            <button
              onClick={resetConversation}
              className="btn-ghost px-3 py-1.5 text-xs"
              type="button"
            >
              <IconRefresh width={14} height={14} /> Reset
            </button>
          </div>
        </div>
      </div>

      <div ref={scrollRef} className="h-[390px] space-y-4 overflow-y-auto bg-white/50 p-5">
        {messages.map((m) => {
          const you = m.speaker === 'user';
          return (
            <div key={m.id} className={`flex ${you ? 'justify-end' : 'justify-start'}`}>
              <div
                className={`max-w-[82%] rounded-2xl px-4 py-3 ${
                  you
                    ? 'rounded-br-sm bg-vermilion text-white'
                    : 'rounded-bl-sm bg-cream text-ink'
                }`}
              >
                {you ? (
                  <p className="font-bold" lang="ja">
                    {m.text}
                  </p>
                ) : (
                  m.line && (
                    <>
                      <p className="font-bold" lang="ja">
                        {m.line.kana}
                      </p>
                      <p className="mt-0.5 text-xs text-ink-soft">{m.line.romaji}</p>
                      <p className="mt-1 text-xs italic text-ink-soft">{m.line.meaning}</p>
                    </>
                  )
                )}
              </div>
            </div>
          );
        })}
        {mode === 'thinking' && (
          <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-sm bg-cream px-4 py-3 text-sm font-bold text-ink-soft">
              …
            </div>
          </div>
        )}
      </div>

      <div className="border-t border-line bg-white/80 p-4">
        <div className="mb-3 flex flex-wrap gap-2">
          {suggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={busy}
              onClick={() => {
                primeSpeech();
                respondTo(s);
              }}
              className="rounded-full border border-line bg-cream px-3 py-1 text-xs font-semibold text-ink-soft transition hover:border-vermilion/50 hover:text-vermilion disabled:opacity-50"
              lang="ja"
            >
              {s}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Type Japanese or romaji…"
            className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-2.5 text-sm outline-none transition focus:border-vermilion/60"
            disabled={busy}
          />
          <div className="flex gap-2">
            <button type="submit" className="btn-primary px-4" disabled={busy || !input.trim()}>
              Send <IconArrowRight width={15} height={15} />
            </button>
            <button
              type="button"
              onClick={handleMic}
              disabled={busy || supported === false}
              title={
                supported === false
                  ? 'Speech recognition needs Chrome or Edge'
                  : 'Speak Japanese to Aoi'
              }
              className={`btn-primary px-4 ${mode === 'listening' ? 'animate-pulse' : ''}`}
            >
              <IconMic width={16} height={16} />
              {mode === 'listening' ? 'Listening…' : 'Speak'}
            </button>
          </div>
        </form>
        <div className="mt-2 min-h-5 text-xs font-semibold text-ink-soft">
          {error ??
            (supported === false
              ? 'Microphone input is unavailable in this browser; typing still works.'
              : 'Tip: short beginner phrases work best — this offline avatar is rule-based, not a cloud AI.')}
        </div>
      </div>
    </section>
  );
}
