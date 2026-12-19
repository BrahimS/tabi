import { describe, expect, it } from 'vitest';
import { mouthShapeAt } from '../lip-sync';

describe('mouthShapeAt', () => {
  it('maps Japanese mora to the vowel mouth shape being spoken', () => {
    const text = 'こんにちは';
    expect(mouthShapeAt(text, 0)).toBe('o');
    expect(mouthShapeAt(text, 1)).toBe('closed');
    expect(mouthShapeAt(text, 2)).toBe('i');
    expect(mouthShapeAt(text, 3)).toBe('i');
    expect(mouthShapeAt(text, 4)).toBe('a');
  });

  it('supports voiced, handakuten, and katakana characters', () => {
    expect(mouthShapeAt('がじぱ', 0)).toBe('a');
    expect(mouthShapeAt('がじぱ', 1)).toBe('i');
    expect(mouthShapeAt('がじぱ', 2)).toBe('a');
    expect(mouthShapeAt('ラーメン', 0)).toBe('a');
    expect(mouthShapeAt('ラーメン', 2)).toBe('e');
  });

  it('keeps kanji and romaji consonants moving with their spoken vowels', () => {
    expect(mouthShapeAt('私は', 0)).toBe('a');
    expect(mouthShapeAt('日本語', 0)).toBe('i');
    expect(mouthShapeAt('日本語', 1)).toBe('o');
    expect(mouthShapeAt('日本語', 2)).toBe('o');
    expect(mouthShapeAt('konnichiwa', 0)).toBe('o');
    expect(mouthShapeAt('konnichiwa', 1)).toBe('o');
    expect(mouthShapeAt('konnichiwa', 2)).toBe('closed');
    expect(mouthShapeAt('konnichiwa', 3)).toBe('i');
  });

  it('closes for pauses, nasals, geminate marks, and punctuation', () => {
    expect(mouthShapeAt('あ、い', 1)).toBe('closed');
    expect(mouthShapeAt('あっ', 1)).toBe('closed');
    expect(mouthShapeAt('あん', 1)).toBe('closed');
    expect(mouthShapeAt('はい。', 2)).toBe('closed');
  });

  it('holds the previous vowel through a long-vowel mark', () => {
    expect(mouthShapeAt('こー', 1)).toBe('o');
    expect(mouthShapeAt('すー', 1)).toBe('u');
  });

  it('is closed outside the spoken range', () => {
    expect(mouthShapeAt('あいう', -1)).toBe('closed');
    expect(mouthShapeAt('あいう', 3)).toBe('closed');
  });
});
