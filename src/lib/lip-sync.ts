export type MouthShape = 'closed' | 'a' | 'i' | 'u' | 'e' | 'o';

const SHAPES = new Map<string, MouthShape>();

for (const [shape, chars] of [
  ['a', 'あかさたなはまやらわがざだばぱぁゃアカサタナハマヤラワガザダバパァャaA'],
  ['i', 'いきしちにひみりぎじぢびぴぃイキシチニヒミリギジヂビピィiI'],
  ['u', 'うくすつぬふむゆるぐずづぶぷゔぅゅウクスツヌフムユルグズヅブプヴゥュuU'],
  ['e', 'えけせてねへめれげぜでべぺぇエケセテネヘメレゲゼデベペェeE'],
  ['o', 'おこそとのほもよろをごぞどぼぽぉょオコソトノホモヨロヲゴゾドボポォョoO'],
] as const) {
  for (const char of chars) SHAPES.set(char, shape);
}

for (const [shape, chars] of [
  ['a', '三会何切司名大払散旅晴曲朝枚楽番疲私簡約腹話買間願食単屋探'],
  ['i', '一七二人右時気水試自色言金日駅行道静'],
  ['u', '九休分夫寒寿少歩符続習部難暑好'],
  ['e', '元円前勉千店教練計雨天先'],
  ['o', '丈予五京今度強本東物由緒都語飲'],
] as const) {
  for (const char of chars) SHAPES.set(char, shape);
}

const LONG_VOWEL_MARKS = new Set(['ー', '〜']);
const CLOSED_MARKS = new Set([
  'ん', 'ン', 'っ', 'ッ',
  '、', '。', '！', '？', '!', '?', ',', '.', '…', '・', ':', ';',
]);

function isSpace(char: string) {
  return /\s/.test(char);
}

function nextVowelShape(text: string, index: number): MouthShape | null {
  for (let next = index + 1; next < Math.min(text.length, index + 4); next += 1) {
    const shape = SHAPES.get(text[next]);
    if (shape) return shape;
    if (CLOSED_MARKS.has(text[next]) || isSpace(text[next])) return null;
  }
  return null;
}

export function mouthShapeAt(text: string, charIndex: number): MouthShape {
  if (charIndex < 0 || charIndex >= text.length) return 'closed';
  const char = text[charIndex];

  if (LONG_VOWEL_MARKS.has(char)) {
    for (let index = charIndex - 1; index >= 0; index -= 1) {
      const previous = SHAPES.get(text[index]);
      if (previous) return previous;
    }
    return 'closed';
  }

  const direct = SHAPES.get(char);
  if (direct) return direct;
  if (CLOSED_MARKS.has(char) || isSpace(char)) return 'closed';

  if (/[a-z]/i.test(char)) {
    if (/[nm]/i.test(char)) {
      return SHAPES.get(text[charIndex + 1]) ?? 'closed';
    }
    return nextVowelShape(text, charIndex) ?? 'closed';
  }

  return /[\u3400-\u9fff]/.test(char) ? 'a' : 'closed';
}
