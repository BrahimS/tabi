import { describe, expect, it } from 'vitest';
import {
  COMMON_JAPANESE_WORDS,
  KANA_KEYS,
  applyDakuten,
  deleteBeforeCursor,
  insertTextAt,
} from '../kana';

describe('kana keyboard editing', () => {
  it('inserts text at the cursor and replaces selections', () => {
    expect(insertTextAt('こんにちは', 0, 0, 'あ')).toEqual({ value: 'あこんにちは', caret: 1 });
    expect(insertTextAt('あいう', 1, 2, 'え')).toEqual({ value: 'あえう', caret: 2 });
  });

  it('deletes selections or the character before the cursor', () => {
    expect(deleteBeforeCursor('あいう', 1, 2)).toEqual({ value: 'あう', caret: 1 });
    expect(deleteBeforeCursor('あいう', 2, 2)).toEqual({ value: 'あう', caret: 1 });
    expect(deleteBeforeCursor('あいう', 0, 0)).toEqual({ value: 'あいう', caret: 0 });
  });

  it('applies dakuten and handakuten to the previous kana', () => {
    expect(applyDakuten('か', 1, '゛')).toEqual({ value: 'が', caret: 1 });
    expect(applyDakuten('さし', 2, '゛')).toEqual({ value: 'さじ', caret: 2 });
    expect(applyDakuten('は', 1, '゜')).toEqual({ value: 'ぱ', caret: 1 });
    expect(applyDakuten('カ', 1, '゛')).toEqual({ value: 'ガ', caret: 1 });
    expect(applyDakuten('あ', 1, '゛')).toEqual({ value: 'あ', caret: 1 });
  });

  it('provides distinct hiragana, katakana, and common word keys', () => {
    expect(new Set(KANA_KEYS.hiragana).size).toBe(KANA_KEYS.hiragana.length);
    expect(new Set(KANA_KEYS.katakana).size).toBe(KANA_KEYS.katakana.length);
    expect(KANA_KEYS.hiragana).toContain('ん');
    expect(KANA_KEYS.katakana).toContain('ン');
    expect(COMMON_JAPANESE_WORDS).toContain('日本');
    expect(COMMON_JAPANESE_WORDS).toContain('駅');
  });
});
