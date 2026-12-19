'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import {
  TUTOR_SCENARIOS,
  interpretAvatarInput,
  type AvatarLine,
  type TutorFeedback,
  type TutorScenario,
  type TutorTone,
} from '@/lib/avatar';
import {
  listenJapanese,
  speechRecognitionSupported,
  type SpeechError,
} from '@/lib/speech';
import { primeSpeech, speakJapaneseNaturally, stopSpeaking } from '@/lib/speak';
import { AoiAvatar, type AvatarMode } from './AoiAvatar';
import { KanaKeyboard } from './KanaKeyboard';
import {
  IconArrowRight,
  IconBook,
  IconCheck,
  IconMic,
  IconRefresh,
  IconSparkle,
  IconVolume,
} from './icons';

interface ChatMessage {
  id: number;
  speaker: 'avatar' | 'user';
  text?: string;
  line?: AvatarLine;
  feedback?: TutorFeedback;
}

interface LipState {
  text: string;
  charIndex: number;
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

const TONES: { id: TutorTone; label: string; blurb: string }[] = [
  { id: 'soft', label: 'Soft', blurb: 'gentle encouragement' },
  { id: 'balanced', label: 'Balanced', blurb: 'clear coaching' },
  { id: 'strict', label: 'Strict', blurb: 'precise corrections' },
];

const scenarioFor = (id: TutorScenario) =>
  TUTOR_SCENARIOS.find((s) => s.id === id) ?? TUTOR_SCENARIOS[0];

function verdictClasses(verdict: TutorFeedback['verdict']): string {
  if (verdict === 'excellent') return 'border-matcha/25 bg-matcha/10 text-matcha';
  if (verdict === 'good') return 'border-gold/30 bg-gold/10 text-gold';
  if (verdict === 'needs-work') return 'border-vermilion/30 bg-vermilion/10 text-vermilion';
  return 'border-line bg-cream text-ink-soft';
}

function FeedbackCard({ feedback }: { feedback: TutorFeedback }) {
  return (
    <div className="mt-2 w-full max-w-[92%] rounded-2xl border border-line bg-white p-3 text-left shadow-sm sm:max-w-[82%]">
      <div className="flex flex-wrap items-center gap-2">
        <span className={`rounded-full border px-2 py-0.5 text-[11px] font-extrabold ${verdictClasses(feedback.verdict)}`}>
          {feedback.verdict === 'needs-work' ? 'needs work' : feedback.verdict}
        </span>
        <span className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
          tutor feedback
        </span>
      </div>

      {feedback.corrected && (
        <div className="mt-2 rounded-xl bg-cream/70 px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
            It is better to say
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-ink" lang="ja">
            {feedback.corrected}
          </p>
        </div>
      )}
      {!feedback.corrected && feedback.scriptForm && (
        <div className="mt-2 rounded-xl bg-cream/70 px-3 py-2">
          <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
            Try it in kana
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-ink" lang="ja">
            {feedback.scriptForm}
          </p>
        </div>
      )}

      <p className="mt-2 text-xs leading-relaxed text-ink-soft">
        <span className="font-bold text-ink">Explanation:</span> {feedback.explanation}
      </p>
      <p className="mt-1 text-xs font-semibold text-ink">{feedback.encouragement}</p>

      {feedback.pronunciation && (
        <div className="mt-3">
          <div className="flex items-center justify-between text-[11px] font-bold">
            <span className="uppercase tracking-wide text-ink-soft">speech clarity</span>
            <span className="text-ink">
              {feedback.pronunciation.score}% · {feedback.pronunciation.label}
            </span>
          </div>
          <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-cream">
            <div
              className={`h-full rounded-full ${
                feedback.pronunciation.label === 'clear'
                  ? 'bg-matcha'
                  : feedback.pronunciation.label === 'understandable'
                    ? 'bg-gold'
                    : 'bg-vermilion'
              }`}
              style={{ width: `${feedback.pronunciation.score}%` }}
            />
          </div>
          <p className="mt-1 text-[11px] leading-snug text-ink-soft">{feedback.pronunciation.note}</p>
        </div>
      )}
    </div>
  );
}

export function AvatarConversation() {
  const firstScenario = TUTOR_SCENARIOS[0];
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: 0, speaker: 'avatar', line: firstScenario.opening },
  ]);
  const [mode, setMode] = useState<AvatarMode>('idle');
  const [input, setInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [supported, setSupported] = useState<boolean | null>(null);
  const [suggestions, setSuggestions] = useState(firstScenario.suggestions);
  const [lastAvatarLine, setLastAvatarLine] = useState<AvatarLine>(firstScenario.opening);
  const [turnCount, setTurnCount] = useState(0);
  const [tone, setTone] = useState<TutorTone>('balanced');
  const [scenario, setScenario] = useState<TutorScenario>('free');
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const [lip, setLip] = useState<LipState | null>(null);
  const nextId = useRef(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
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
    setLip(null);
    setMode('speaking');
    await speakJapaneseNaturally(line.kana, 0.97, (text, charIndex) => {
      if (charIndex < 0) {
        setLip(null);
        return;
      }
      setLip((current) =>
        current?.text === text && current.charIndex === charIndex
          ? current
          : { text, charIndex },
      );
    });
    setLip(null);
    setMode((m) => (m === 'speaking' ? 'idle' : m));
  }, []);

  const respondTo = useCallback(
    (rawText: string, recognition?: { confidence?: number }) => {
      const text = rawText.trim();
      if (!text) return;
      stopSpeaking();
      setError(null);
      const interpretation = interpretAvatarInput(text, turnCount, {
        tone,
        scenario,
        confidence: recognition?.confidence ?? null,
      });
      setMessages((prev) => [
        ...prev,
        { id: nextId.current++, speaker: 'user', text, feedback: interpretation.feedback },
      ]);
      setMode('thinking');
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
      }, 520);
    },
    [lastAvatarLine, scenario, speakLine, tone, turnCount],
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
      respondTo(res.transcript, { confidence: res.confidence });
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

  function resetConversation(target: TutorScenario = scenario) {
    const meta = scenarioFor(target);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
    stopSpeaking();
    setLip(null);
    setMessages([{ id: 0, speaker: 'avatar', line: meta.opening }]);
    setSuggestions(meta.suggestions);
    setLastAvatarLine(meta.opening);
    setTurnCount(0);
    setError(null);
    setMode('idle');
  }

  function chooseScenario(target: TutorScenario) {
    setScenario(target);
    resetConversation(target);
  }

  const busy = mode === 'listening' || mode === 'thinking';
  const scenarioMeta = scenarioFor(scenario);

  return (
    <section className="overflow-hidden rounded-3xl border border-line bg-white shadow-xl shadow-vermilion/5">
      <div className="grid lg:min-h-[720px] lg:grid-cols-[310px_minmax(0,1fr)]">
        {/* Tutor presence panel */}
        <aside className="relative overflow-hidden bg-gradient-to-br from-vermilion-dark via-vermilion to-gold/85 p-5 text-white sm:p-6">
          <div aria-hidden className="absolute -right-8 -top-12 select-none text-[10rem] font-extrabold leading-none text-white/10" lang="ja">
            先生
          </div>
          <div className="relative flex h-full flex-col">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-[0.2em] text-white/75">
                  Private tutor
                </p>
                <h2 className="mt-1 text-3xl font-extrabold tracking-tight">Aoi</h2>
                <p className="mt-1 text-sm font-semibold text-white/80">
                  Supportive Japanese conversation tutor
                </p>
              </div>
              <span
                className={`rounded-full border px-2.5 py-1 text-xs font-bold backdrop-blur ${
                  mode === 'listening'
                    ? 'border-white/50 bg-white/20 text-white'
                    : mode === 'speaking'
                      ? 'border-matcha/40 bg-matcha/25 text-white'
                      : 'border-white/25 bg-white/10 text-white/85'
                }`}
              >
                {MODE_LABEL[mode]}
              </span>
            </div>

            <div className="mx-auto mt-5">
              <AoiAvatar mode={mode} variant="portrait" scenario={scenario} speech={lip} />
            </div>

            <div className="mt-5 rounded-2xl border border-white/20 bg-white/12 p-4 backdrop-blur">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-white/70">
                <IconVolume width={14} height={14} /> Live caption
              </div>
              <p className="mt-2 text-lg font-extrabold leading-snug" lang="ja">
                {lastAvatarLine.kana}
              </p>
              <p className="mt-1 text-xs text-white/75">{lastAvatarLine.romaji}</p>
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={replay} className="rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20" type="button">
                <IconVolume width={14} height={14} className="mr-1 inline" /> Replay
              </button>
              <button onClick={() => resetConversation()} className="rounded-xl border border-white/25 bg-white/10 px-3 py-2 text-xs font-bold text-white transition hover:bg-white/20" type="button">
                <IconRefresh width={14} height={14} className="mr-1 inline" /> Reset
              </button>
            </div>

          </div>
        </aside>

        {/* Conversation panel */}
        <div className="flex min-h-[640px] flex-col bg-paper/70">
          <div className="border-b border-line bg-white/75 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-vermilion">
                  <IconSparkle width={14} height={14} /> Real-time tutor feedback
                </p>
                <h3 className="mt-1 text-xl font-extrabold">
                  {scenarioMeta.label} practice <span className="text-ink-soft" lang="ja">· {scenarioMeta.japanese}</span>
                </h3>
                <p className="mt-1 max-w-2xl text-sm text-ink-soft">
                  Speak freely. Aoi responds aloud, suggests what to say next, and gently corrects grammar,
                  word choice, script use, and speech clarity after every message.
                </p>
              </div>
              <span className="chip capitalize">{tone} tone</span>
            </div>

            <div className="mt-4 grid gap-3 xl:grid-cols-[220px_minmax(0,1fr)]">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                  Coaching intensity
                </p>
                <div className="mt-1.5 grid grid-cols-3 gap-1 rounded-2xl bg-cream p-1">
                  {TONES.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTone(t.id)}
                      aria-pressed={tone === t.id}
                      title={t.blurb}
                      className={`rounded-xl px-2 py-1.5 text-xs font-extrabold transition ${
                        tone === t.id
                          ? 'bg-vermilion text-white shadow-sm'
                          : 'text-ink-soft hover:bg-white hover:text-ink'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wide text-ink-soft">
                  Practice scenario
                </p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {TUTOR_SCENARIOS.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => chooseScenario(s.id)}
                      aria-pressed={scenario === s.id}
                      className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                        scenario === s.id
                          ? 'border-vermilion bg-vermilion text-white shadow-sm'
                          : 'border-line bg-white text-ink-soft hover:border-vermilion/40 hover:text-vermilion'
                      }`}
                    >
                      {s.label} <span className={scenario === s.id ? 'text-white/75' : 'text-ink-soft/70'} lang="ja">{s.japanese}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div ref={scrollRef} className="h-[470px] flex-1 space-y-4 overflow-y-auto p-5">
            {messages.map((m) => {
              const you = m.speaker === 'user';
              return (
                <div key={m.id} className={`flex ${you ? 'justify-end' : 'justify-start'}`}>
                  {you ? (
                    <div className="flex max-w-full flex-col items-end">
                      <div className="max-w-[82%] rounded-2xl rounded-br-sm bg-vermilion px-4 py-3 text-white">
                        <p className="font-bold" lang="ja">
                          {m.text}
                        </p>
                      </div>
                      {m.feedback && <FeedbackCard feedback={m.feedback} />}
                    </div>
                  ) : (
                    <div className="max-w-[85%] rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 shadow-sm">
                      {m.line && (
                        <>
                          <p className="font-bold" lang="ja">
                            {m.line.kana}
                          </p>
                          <p className="mt-0.5 text-xs text-ink-soft">{m.line.romaji}</p>
                          <p className="mt-1 text-xs italic text-ink-soft">{m.line.meaning}</p>
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
            {mode === 'thinking' && (
              <div className="flex justify-start">
                <div className="rounded-2xl rounded-bl-sm border border-line bg-white px-4 py-3 text-sm font-bold text-ink-soft shadow-sm">
                  Aoi is thinking…
                </div>
              </div>
            )}
          </div>

          <div className="relative border-t border-line bg-white/90 p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-ink-soft">
                <IconBook width={14} height={14} /> Helpful suggestions
              </div>
              <button
                type="button"
                onClick={() => setKeyboardOpen((open) => !open)}
                aria-expanded={keyboardOpen}
                className={`rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                  keyboardOpen
                    ? 'border-vermilion bg-vermilion text-white'
                    : 'border-line bg-white text-ink-soft hover:border-vermilion/50 hover:text-vermilion'
                }`}
              >
                <span lang="ja" className="mr-1">あ</span> Keyboard
              </button>
            </div>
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
                  className="rounded-full border border-line bg-cream px-3 py-1.5 text-xs font-bold text-ink-soft transition hover:border-vermilion/50 hover:text-vermilion disabled:opacity-50"
                  lang="ja"
                >
                  {s}
                </button>
              ))}
            </div>

            {keyboardOpen && (
              <KanaKeyboard
                value={input}
                inputRef={inputRef}
                onChange={setInput}
                onClose={() => setKeyboardOpen(false)}
                disabled={busy}
              />
            )}

            <form onSubmit={submit} className="flex flex-col gap-2 sm:flex-row">
              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Type Japanese or romaji…"
                inputMode={keyboardOpen ? 'none' : 'text'}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                className="min-w-0 flex-1 rounded-xl border border-line bg-white px-4 py-3 text-sm outline-none transition focus:border-vermilion/60"
                disabled={busy}
              />
              <div className="flex flex-wrap gap-2">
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
            <div className="mt-2 flex min-h-5 items-center gap-1.5 text-xs font-semibold text-ink-soft">
              {error ? (
                <span className="text-vermilion">{error}</span>
              ) : supported === false ? (
                'Microphone input is unavailable in this browser; typing still works.'
              ) : (
                <>
                  <IconCheck width={13} height={13} className="text-matcha" />
                  Offline tutor: feedback is heuristic and immediate — no external AI tutor service is used.
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
