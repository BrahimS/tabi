export type KanaScript = 'hiragana' | 'katakana';

export const KANA_KEYS: Record<KanaScript, string[]> = {
  hiragana: [
    'あ', 'い', 'う', 'え', 'お',
    'か', 'き', 'く', 'け', 'こ',
    'さ', 'し', 'す', 'せ', 'そ',
    'た', 'ち', 'つ', 'て', 'と',
    'な', 'に', 'ぬ', 'ね', 'の',
    'は', 'ひ', 'ふ', 'へ', 'ほ',
    'ま', 'み', 'む', 'め', 'も',
    'や', 'ゆ', 'よ',
    'ら', 'り', 'る', 'れ', 'ろ',
    'わ', 'を', 'ん',
    'っ', 'ゃ', 'ゅ', 'ょ', 'ー',
  ],
  katakana: [
    'ア', 'イ', 'ウ', 'エ', 'オ',
    'カ', 'キ', 'ク', 'ケ', 'コ',
    'サ', 'シ', 'ス', 'セ', 'ソ',
    'タ', 'チ', 'ツ', 'テ', 'ト',
    'ナ', 'ニ', 'ヌ', 'ネ', 'ノ',
    'ハ', 'ヒ', 'フ', 'ヘ', 'ホ',
    'マ', 'ミ', 'ム', 'メ', 'モ',
    'ヤ', 'ユ', 'ヨ',
    'ラ', 'リ', 'ル', 'レ', 'ロ',
    'ワ', 'ヲ', 'ン',
    'ッ', 'ャ', 'ュ', 'ョ', 'ー',
  ],
};

export const COMMON_JAPANESE_WORDS = [
  '日本', '日本語', '私', '元気', '駅', '東京', '京都', '切符',
  '食べたい', '飲みたい', '行きたい', '買いたい', '見たい', '今日', '明日', '何時',
  '円', '電車', '空港', '水', '寿司', '美味しい', '右', '左',
  '前', '後', '上', '下', '大', '小', '中', '人',
];

const DAKUTEN_MAP: Record<string, string> = {
  か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご',
  さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ',
  た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど',
  は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ',
  う: 'ゔ',
  カ: 'ガ', キ: 'ギ', ク: 'グ', ケ: 'ゲ', コ: 'ゴ',
  サ: 'ザ', シ: 'ジ', ス: 'ズ', セ: 'ゼ', ソ: 'ゾ',
  タ: 'ダ', チ: 'ヂ', ツ: 'ヅ', テ: 'デ', ト: 'ド',
  ハ: 'バ', ヒ: 'ビ', フ: 'ブ', ヘ: 'ベ', ホ: 'ボ',
  ウ: 'ヴ',
};

const HANDAKUTEN_MAP: Record<string, string> = {
  は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ',
  ハ: 'パ', ヒ: 'ピ', フ: 'プ', ヘ: 'ペ', ホ: 'ポ',
};

export interface EditResult {
  value: string;
  caret: number;
}

function bounded(value: string, position: number): number {
  return Math.max(0, Math.min(value.length, position));
}

export function insertTextAt(value: string, start: number, end: number, insert: string): EditResult {
  const safeStart = bounded(value, start);
  const safeEnd = Math.max(safeStart, bounded(value, end));
  return {
    value: value.slice(0, safeStart) + insert + value.slice(safeEnd),
    caret: safeStart + insert.length,
  };
}

export function deleteBeforeCursor(value: string, start: number, end: number): EditResult {
  const safeStart = bounded(value, start);
  const safeEnd = Math.max(safeStart, bounded(value, end));
  if (safeStart !== safeEnd) {
    return { value: value.slice(0, safeStart) + value.slice(safeEnd), caret: safeStart };
  }
  if (safeStart === 0) return { value, caret: 0 };
  const chars = Array.from(value.slice(0, safeStart));
  chars.pop();
  const before = chars.join('');
  return { value: before + value.slice(safeEnd), caret: before.length };
}

export function applyDakuten(value: string, caretPosition: number, mark: '゛' | '゜'): EditResult {
  const caret = bounded(value, caretPosition);
  if (caret === 0) return { value, caret };
  const before = Array.from(value.slice(0, caret));
  const last = before[before.length - 1];
  const converted = mark === '゛' ? DAKUTEN_MAP[last] : HANDAKUTEN_MAP[last];
  if (!converted) return { value, caret };
  before[before.length - 1] = converted;
  const nextBefore = before.join('');
  return { value: nextBefore + value.slice(caret), caret: nextBefore.length };
}
