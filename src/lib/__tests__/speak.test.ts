import { describe, expect, it } from 'vitest';
import { naturalSpeechChunks } from '../speak';

describe('naturalSpeechChunks', () => {
  it('splits Japanese sentences while preserving punctuation', () => {
    expect(naturalSpeechChunks('こんにちは！私はあおいです。お元気ですか？')).toEqual([
      'こんにちは！',
      '私はあおいです。',
      'お元気ですか？',
    ]);
  });

  it('keeps a short unpunctuated reply as one chunk', () => {
    expect(naturalSpeechChunks('どういたしまして')).toEqual(['どういたしまして']);
  });
});
