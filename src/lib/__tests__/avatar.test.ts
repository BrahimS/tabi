import { describe, expect, it } from 'vitest';
import { interpretAvatarInput } from '../avatar';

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
  });
});
