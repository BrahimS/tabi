/** Browser speech synthesis for Japanese text-to-speech. */

let primed = false;
// Chrome can garbage-collect an in-flight utterance; keep a live reference.
let liveUtterance: SpeechSynthesisUtterance | null = null;
let retryTimer: ReturnType<typeof setTimeout> | null = null;
let naturalSpeechGeneration = 0;
const intentionallyStopped = new Set<SpeechSynthesisUtterance>();

export function primeSpeech() {
  if (typeof window === 'undefined' || primed) return;
  primed = true;
  try {
    if ('speechSynthesis' in window) {
      const synth = window.speechSynthesis;
      synth.getVoices();
      // Voice list loads async — keep it warm.
      synth.onvoiceschanged = () => synth.getVoices();
    }
  } catch {
    // speech not available — ignore
  }
}

function preferredJapaneseVoice(synth: SpeechSynthesis): SpeechSynthesisVoice | null {
  const voices = synth.getVoices().filter((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith('ja'),
  );
  let best: { voice: SpeechSynthesisVoice; score: number } | null = null;
  for (const voice of voices) {
    const label = `${voice.name} ${voice.voiceURI}`.toLowerCase();
    let score = 0;
    if (label.includes('aoi')) score += 100;
    if (label.includes('nanami') || label.includes('haruka') || label.includes('ayumi')) score += 80;
    if (label.includes('kyoko') || label.includes('siri')) score += 55;
    if (label.includes('natural') || label.includes('neural')) score += 25;
    if (label.includes('google')) score += 10;
    if (score > 0 && (!best || score > best.score)) best = { voice, score };
  }
  return best?.voice ?? null;
}

type BoundaryHandler = (charIndex: number) => void;

function speakOnce(
  text: string,
  rate: number,
  onDone: (() => void) | undefined,
  retried: boolean,
  onBoundary?: BoundaryHandler,
) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onDone?.();
    return;
  }
  const synth = window.speechSynthesis;
  // cancel() immediately before speak() can drop the new utterance in Chrome —
  // only cancel when something is actually queued or playing.
  if (synth.speaking || synth.pending || synth.paused) {
    if (liveUtterance) intentionallyStopped.add(liveUtterance);
    synth.cancel();
  }

  const u = new SpeechSynthesisUtterance(text);
  u.lang = 'ja-JP';
  u.rate = rate;
  u.pitch = 1.02;
  // Prefer a natural Japanese voice when the browser exposes one. If that
  // voice is dropped by Chrome, the retry falls back to the default voice.
  const voice = retried ? null : preferredJapaneseVoice(synth);
  if (voice) u.voice = voice;
  liveUtterance = u;

  let finished = false;
  let guard: ReturnType<typeof setTimeout> | null = null;
  let fallbackTimer: ReturnType<typeof setInterval> | null = null;
  let fallbackStartTimer: ReturnType<typeof setTimeout> | null = null;
  let fallbackStarted = 0;
  let fallbackMoraMs = 118 / Math.max(rate, 0.5);
  let fallbackIndex = -1;
  const stopFallback = () => {
    if (fallbackTimer) clearInterval(fallbackTimer);
    if (fallbackStartTimer) clearTimeout(fallbackStartTimer);
    fallbackTimer = null;
    fallbackStartTimer = null;
  };
  const startFallback = () => {
    if (!onBoundary || fallbackTimer) return;
    fallbackMoraMs = Math.max(70, 118 / Math.max(rate, 0.5));
    fallbackStarted = Date.now();
    fallbackTimer = setInterval(() => {
      const next = Math.min(text.length - 1, Math.floor((Date.now() - fallbackStarted) / fallbackMoraMs));
      if (next !== fallbackIndex) {
        fallbackIndex = next;
        onBoundary(next);
      }
    }, 45);
  };
  const finish = () => {
    if (finished) return;
    finished = true;
    stopFallback();
    intentionallyStopped.delete(u);
    if (guard) clearTimeout(guard);
    if (liveUtterance === u) liveUtterance = null;
    onDone?.();
  };
  guard = setTimeout(finish, Math.max(5000, text.length * 260 + 1500));

  u.onstart = startFallback;
  u.onboundary = (event) => {
    if (event.charIndex < 0) return;
    fallbackIndex = event.charIndex;
    if (fallbackTimer) {
      fallbackStarted = Date.now() - event.charIndex * fallbackMoraMs;
    }
    onBoundary?.(event.charIndex);
  };
  if (onBoundary) fallbackStartTimer = setTimeout(startFallback, 140);
  u.onend = finish;
  u.onerror = (e) => {
    // An intentional cancel is not a failure and must not restart speech.
    if (intentionallyStopped.has(u)) {
      finish();
      return;
    }
    // 'interrupted'/'audio-busy' means Chrome dropped it — retry once cleanly.
    if (!retried && (e.error === 'interrupted' || e.error === 'audio-busy')) {
      finished = true;
      if (guard) clearTimeout(guard);
      if (liveUtterance === u) liveUtterance = null;
      stopFallback();
      if (retryTimer) clearTimeout(retryTimer);
      retryTimer = setTimeout(() => speakOnce(text, rate, onDone, true, onBoundary), 250);
      return;
    }
    finish();
  };
  synth.speak(u);
  // Chrome/macOS auto-pauses the synth after ~15s idle — nudge it awake.
  if (synth.paused) synth.resume();
}

export function speakJapanese(text: string, rate = 0.85) {
  speakOnce(text, rate, undefined, false);
}

export function speakJapaneseAsync(
  text: string,
  rate = 0.85,
  onBoundary?: BoundaryHandler,
): Promise<void> {
  return new Promise((resolve) => speakOnce(text, rate, resolve, false, onBoundary));
}

export function naturalSpeechChunks(text: string): string[] {
  return (text.replace(/\s+/g, ' ').trim().match(/[^。！？!?]+[。！？!?]?/g) ?? [text])
    .map((part) => part.trim())
    .filter(Boolean);
}

function pause(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms));
}

type SpeechProgressHandler = (text: string, charIndex: number) => void;

/** Speak longer replies sentence-by-sentence, with short conversational pauses. */
export async function speakJapaneseNaturally(
  text: string,
  rate = 0.97,
  onBoundary?: SpeechProgressHandler,
) {
  const chunks = naturalSpeechChunks(text);
  const generation = ++naturalSpeechGeneration;
  for (let index = 0; index < chunks.length; index += 1) {
    if (generation !== naturalSpeechGeneration) return;
    await speakJapaneseAsync(chunks[index], rate, (charIndex) =>
      onBoundary?.(chunks[index], charIndex),
    );
    if (generation !== naturalSpeechGeneration) return;
    if (index < chunks.length - 1) {
      onBoundary?.(chunks[index], -1);
      await pause(180);
    }
  }
}

export function stopSpeaking() {
  naturalSpeechGeneration += 1;
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  if (liveUtterance) intentionallyStopped.add(liveUtterance);
  window.speechSynthesis.cancel();
}
