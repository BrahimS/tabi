import { describe, expect, it } from 'vitest';
import { TUTOR_SCENARIOS, interpretAvatarInput } from '../avatar';

describe('interpretAvatarInput', () => {
  it('recognizes Japanese greetings', () => {
    const r = interpretAvatarInput('こんにちは！');
    expect(r.intent).toBe('greeting');
    expect(r.matched).toBe(true);
    expect(r.reply.kana).toContain('こんにちは');
  });

  it('recognizes romaji travel phrases', () => {
    const r = interpretAvatarInput('nihon e ikitai desu');
    expect(r.intent).toBe('travel');
    expect(r.reply.kana).toContain('日本旅行');
  });

  it('recognizes food topics from speech-style text', () => {
    const r = interpretAvatarInput('ラーメンを食べたいです');
    expect(r.intent).toBe('food');
  });

  it('prioritizes how-are-you questions over wellbeing answers', () => {
    const r = interpretAvatarInput('お元気ですか');
    expect(r.intent).toBe('how_are_you');
  });

  it('falls back politely for unknown input', () => {
    const r = interpretAvatarInput('xyzzy');
    expect(r.intent).toBe('fallback');
    expect(r.matched).toBe(false);
    expect(r.suggestions.length).toBeGreaterThan(0);
    expect(r.feedback.verdict).toBe('unclear');
  });

  it('corrects a missing destination particle', () => {
    const r = interpretAvatarInput('日本行きたいです');
    expect(r.feedback.corrected).toBe('日本へ行きたいです');
    expect(r.feedback.verdict).toBe('needs-work');
    expect(r.feedback.explanation).toContain('へ');
  });

  it('turns understood romaji into kana practice feedback', () => {
    const r = interpretAvatarInput('nihon e ikitai desu');
    expect(r.matched).toBe(true);
    expect(r.feedback.scriptForm).toBe('にほんへいきたいです');
    expect(r.feedback.verdict).toBe('good');
  });

  it('uses tone-aware encouragement', () => {
    const soft = interpretAvatarInput('駅どこですか', 0, { tone: 'soft' });
    const strict = interpretAvatarInput('駅どこですか', 0, { tone: 'strict' });
    expect(soft.feedback.encouragement).not.toBe(strict.feedback.encouragement);
    expect(strict.feedback.encouragement).toContain('repeat');
  });

  it('scores speech confidence as pronunciation feedback', () => {
    const r = interpretAvatarInput('こんにちは', 0, { confidence: 0.92 });
    expect(r.feedback.pronunciation?.score).toBe(92);
    expect(r.feedback.pronunciation?.label).toBe('clear');
  });

  it('adds hotel and shopping tutor intents', () => {
    expect(interpretAvatarInput('チェックインをお願いします').intent).toBe('hotel');
    expect(interpretAvatarInput('Mサイズはありますか').intent).toBe('shopping');
  });

  it('provides distinct scenario openings and prompts', () => {
    expect(new Set(TUTOR_SCENARIOS.map((s) => s.opening.kana)).size).toBe(TUTOR_SCENARIOS.length);
    for (const scenario of TUTOR_SCENARIOS) {
      expect(scenario.suggestions.length).toBeGreaterThanOrEqual(4);
      for (const prompt of scenario.suggestions) {
        expect(interpretAvatarInput(prompt, 0, { scenario: scenario.id }).matched).toBe(true);
      }
    }
  });

  it('understands the dedicated travel-scenario prompts', () => {
    expect(interpretAvatarInput('切符を一枚ください').intent).toBe('ticket');
    expect(interpretAvatarInput('朝ごはんは何時ですか').intent).toBe('time');
    expect(interpretAvatarInput('カードで払えますか').intent).toBe('payment');
    expect(interpretAvatarInput('お会計をお願いします').intent).toBe('food');
    expect(interpretAvatarInput('これをください').intent).toBe('shopping');
  });

  it('corrects missing object particles in travel requests', () => {
    const r = interpretAvatarInput('切符ください');
    expect(r.feedback.corrected).toBe('切符をください');
    expect(r.feedback.explanation).toContain('を');
  });

  it('does not call bare fragments excellent Japanese', () => {
    const r = interpretAvatarInput('日本');
    expect(r.matched).toBe(true);
    expect(r.feedback.verdict).toBe('good');
    expect(r.feedback.explanation).toContain('incomplete or casual');
  });

  it('recognizes polite past-tense replies as natural', () => {
    const r = interpretAvatarInput('疲れました');
    expect(r.feedback.verdict).toBe('excellent');
  });

  it('keeps scenario prompts when input is not understood', () => {
    const r = interpretAvatarInput('xyzzy', 0, { scenario: 'restaurant' });
    expect(r.matched).toBe(false);
    expect(r.suggestions).toContain('お会計をお願いします');
  });
});
