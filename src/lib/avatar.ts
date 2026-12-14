import { normKana, romajiToKana } from './speech';

export interface AvatarLine {
  kana: string;
  romaji: string;
  meaning: string;
}

export interface AvatarInterpretation {
  intent: string;
  reply: AvatarLine;
  suggestions: string[];
  matched: boolean;
}

interface AvatarIntent {
  id: string;
  patterns: string[];
  replies: AvatarLine[];
  suggestions: string[];
}

export const AVATAR_OPENING: AvatarLine = {
  kana: 'こんにちは！私はあおいです。日本語で話しましょう。お元気ですか？',
  romaji: 'konnichiwa! watashi wa Aoi desu. nihongo de hanashimashō. ogenki desu ka?',
  meaning: "Hello! I'm Aoi. Let's speak in Japanese. How are you?",
};

export const AVATAR_FALLBACK: AvatarLine = {
  kana: 'ごめんなさい。もう少し簡単に言ってください。',
  romaji: 'gomennasai. mō sukoshi kantan ni itte kudasai.',
  meaning: "Sorry — please say it a little more simply.",
};

export const DEFAULT_AVATAR_SUGGESTIONS = [
  'こんにちは',
  '元気です',
  '日本へ行きたいです',
  'ラーメンが食べたいです',
  '駅はどこですか？',
  'さようなら',
];

const AVATAR_INTENTS: AvatarIntent[] = [
  {
    id: 'repeat',
    patterns: ['もう一度', 'もういちど', 'ゆっくり', 'one more time', 'again', 'slowly'],
    replies: [
      {
        kana: 'はい、もう一度言います。',
        romaji: 'hai, mō ichido iimasu.',
        meaning: "Yes, I'll say it again.",
      },
    ],
    suggestions: ['元気です', 'はじめまして', 'ゆっくりお願いします'],
  },
  {
    id: 'how_are_you',
    patterns: ['お元気ですか', 'おげんきですか', '元気ですか', 'げんきですか', 'how are you', 'ogenki desu ka'],
    replies: [
      {
        kana: 'はい、元気です！あなたは？',
        romaji: 'hai, genki desu! anata wa?',
        meaning: "Yes, I'm well! And you?",
      },
    ],
    suggestions: ['元気です', '少し疲れました', 'はじめまして'],
  },
  {
    id: 'morning',
    patterns: ['おはよう', 'good morning', 'ohayo', 'ohayou'],
    replies: [
      {
        kana: 'おはようございます。今日はいい日ですね！',
        romaji: 'ohayō gozaimasu. kyō wa ii hi desu ne!',
        meaning: "Good morning. It's a nice day, isn't it!",
      },
    ],
    suggestions: ['お元気ですか？', '日本語を勉強します', 'さようなら'],
  },
  {
    id: 'evening',
    patterns: ['こんばんは', 'good evening', 'konbanwa'],
    replies: [
      {
        kana: 'こんばんは！今日はどうでしたか？',
        romaji: 'konbanwa! kyō wa dō deshita ka?',
        meaning: 'Good evening! How was your day?',
      },
    ],
    suggestions: ['楽しかったです', '疲れました', 'おやすみなさい'],
  },
  {
    id: 'greeting',
    patterns: ['こんにちは', 'こんにちわ', 'hello', 'hi', 'konnichiwa'],
    replies: [
      {
        kana: 'こんにちは！元気ですか？',
        romaji: 'konnichiwa! genki desu ka?',
        meaning: 'Hello! How are you?',
      },
    ],
    suggestions: ['元気です', 'はじめまして', '日本へ行きたいです'],
  },
  {
    id: 'introduction',
    patterns: ['はじめまして', 'よろしく', '名前', 'なまえ', 'おなまえ', 'hajimemashite', 'yoroshiku', 'name'],
    replies: [
      {
        kana: 'はじめまして！私はあおいです。よろしくお願いします。',
        romaji: 'hajimemashite! watashi wa Aoi desu. yoroshiku onegai shimasu.',
        meaning: "Nice to meet you! I'm Aoi. Pleased to meet you.",
      },
    ],
    suggestions: ['よろしくお願いします', '日本語を勉強しています', 'お元気ですか？'],
  },
  {
    id: 'wellbeing',
    patterns: ['元気です', 'げんきです', '大丈夫', 'だいじょうぶ', 'いいです', 'genki desu', 'fine', 'good', 'okay'],
    replies: [
      {
        kana: 'よかったです！今日は何をしましょうか？',
        romaji: 'yokatta desu! kyō wa nani o shimashō ka?',
        meaning: "That's good! What shall we do today?",
      },
    ],
    suggestions: ['日本語を勉強したいです', '旅行したいです', '食べたいです'],
  },
  {
    id: 'thanks',
    patterns: ['ありがとう', 'thank'],
    replies: [
      {
        kana: 'どういたしまして！',
        romaji: 'dōitashimashite!',
        meaning: "You're welcome!",
      },
    ],
    suggestions: ['さようなら', 'もう一度お願いします', '日本語が好きです'],
  },
  {
    id: 'apology',
    patterns: ['ごめん', 'すみません', 'sorry'],
    replies: [
      {
        kana: '大丈夫ですよ！ゆっくり練習しましょう。',
        romaji: 'daijōbu desu yo! yukkuri renshū shimashō.',
        meaning: "It's okay! Let's practice slowly.",
      },
    ],
    suggestions: ['ありがとうございます', 'もう一度お願いします', 'わかりません'],
  },
  {
    id: 'unclear',
    patterns: ['わかりません', '分かりません', '分からない', 'わからない', 'wakarimasen', "don't understand"],
    replies: [
      {
        kana: '大丈夫です。簡単に言いますね。',
        romaji: 'daijōbu desu. kantan ni iimasu ne.',
        meaning: "No problem. I'll say it simply.",
      },
    ],
    suggestions: ['こんにちは', '元気です', 'ありがとうございます'],
  },
  {
    id: 'food',
    patterns: ['食べ', 'たべ', 'ラーメン', 'らーめん', '寿司', 'すし', 'お腹', 'おなか', 'eat', 'food', 'hungry', 'ramen', 'sushi'],
    replies: [
      {
        kana: 'いいですね！日本ではラーメンと寿司が人気です。何を食べたいですか？',
        romaji: 'ii desu ne! Nihon de wa rāmen to sushi ga ninki desu. nani o tabetai desu ka?',
        meaning: 'Nice! Ramen and sushi are popular in Japan. What do you want to eat?',
      },
    ],
    suggestions: ['ラーメンが食べたいです', '寿司が食べたいです', 'いくらですか？'],
  },
  {
    id: 'like',
    patterns: ['好き', 'すき', '大好き', 'だいすき', 'suki', 'like', 'love'],
    replies: [
      {
        kana: '私も日本が好きです！あなたの好きな食べ物は何ですか？',
        romaji: 'watashi mo Nihon ga suki desu! anata no suki na tabemono wa nan desu ka?',
        meaning: 'I like Japan too! What food do you like?',
      },
    ],
    suggestions: ['ラーメンが好きです', '寿司が好きです', '日本が好きです'],
  },
  {
    id: 'travel',
    patterns: ['旅行', 'りょこう', '日本', 'にほん', '東京', 'とうきょう', '京都', 'きょうと', '行きたい', 'いきたい', 'travel', 'japan', 'tokyo', 'kyoto'],
    replies: [
      {
        kana: '日本旅行は楽しいですよ。東京と京都、どちらが好きですか？',
        romaji: 'Nihon ryokō wa tanoshii desu yo. Tōkyō to Kyōto, dochira ga suki desu ka?',
        meaning: 'Traveling in Japan is fun. Tokyo or Kyoto — which do you like?',
      },
    ],
    suggestions: ['東京が好きです', '京都へ行きたいです', '駅はどこですか？'],
  },
  {
    id: 'study',
    patterns: ['勉強', 'べんきょう', '日本語', 'にほんご', 'study', 'japanese', 'benkyou'],
    replies: [
      {
        kana: '日本語の勉強、えらいですね！一緒に練習しましょう。',
        romaji: 'nihongo no benkyō, erai desu ne! issho ni renshū shimashō.',
        meaning: "Studying Japanese — good for you! Let's practice together.",
      },
    ],
    suggestions: ['ありがとうございます', '難しいです', 'もう一度お願いします'],
  },
  {
    id: 'directions',
    patterns: ['どこ', '道', 'みち', '駅', 'えき', 'トイレ', 'といれ', 'where', 'station', 'toilet'],
    replies: [
      {
        kana: '駅はあちらです。まっすぐ行って、右に曲がってください。',
        romaji: 'eki wa achira desu. massugu itte, migi ni magatte kudasai.',
        meaning: 'The station is over there. Go straight, then turn right.',
      },
    ],
    suggestions: ['ありがとうございます', 'もう一度お願いします', 'いくらですか？'],
  },
  {
    id: 'price',
    patterns: ['いくら', '円', 'えん', 'お金', 'おかね', '買いたい', 'かいたい', 'how much', 'buy', 'yen'],
    replies: [
      {
        kana: 'それは千円です。カードで払えますか？',
        romaji: 'sore wa sen-en desu. kādo de haraemasu ka?',
        meaning: "That's 1,000 yen. Can you pay by card?",
      },
    ],
    suggestions: ['はい、払えます', '現金で払います', 'ありがとうございます'],
  },
  {
    id: 'weather',
    patterns: ['天気', 'てんき', '雨', 'あめ', '晴れ', 'はれ', 'weather', 'rain', 'sunny'],
    replies: [
      {
        kana: '今日は晴れです。散歩にいい天気ですね。',
        romaji: 'kyō wa hare desu. sanpo ni ii tenki desu ne.',
        meaning: "It's sunny today. Nice weather for a walk.",
      },
    ],
    suggestions: ['いいですね', '暑いです', '寒いです'],
  },
  {
    id: 'yes',
    patterns: ['はい', 'うん', 'yes'],
    replies: [
      {
        kana: 'いいですね！次に行きましょう。',
        romaji: 'ii desu ne! tsugi ni ikimashō.',
        meaning: "Great! Let's move on.",
      },
    ],
    suggestions: ['日本へ行きたいです', 'ラーメンが食べたいです', 'さようなら'],
  },
  {
    id: 'no',
    patterns: ['いいえ', 'だめです', 'no'],
    replies: [
      {
        kana: 'そうですか。大丈夫ですよ。',
        romaji: 'sō desu ka. daijōbu desu yo.',
        meaning: "I see. That's okay.",
      },
    ],
    suggestions: ['わかりません', 'もう一度お願いします', 'ありがとうございます'],
  },
  {
    id: 'goodbye',
    patterns: ['さようなら', 'じゃあね', 'おやすみ', 'bye', 'goodbye', 'good night', 'sayonara'],
    replies: [
      {
        kana: 'また会いましょう！練習を続けてくださいね。',
        romaji: 'mata aimashō! renshū o tsuzukete kudasai ne.',
        meaning: "Let's meet again! Please keep practicing.",
      },
    ],
    suggestions: ['こんにちは', 'ありがとうございます', 'じゃあね'],
  },
];

function compact(s: string): string {
  return s
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/[\s\u3000.,!?。、！？・'’\-]/g, '');
}

function forms(s: string): string[] {
  const natural = s.normalize('NFKC').trim().toLowerCase();
  const tight = compact(s);
  const kana = normKana(s);
  const roman = romajiToKana(tight);
  return [...new Set([natural, tight, kana, roman].filter(Boolean))];
}

function scoreForms(input: string, pattern: string): number {
  if (!input || !pattern) return 0;
  if (input === pattern) return 100 + pattern.length;
  if (pattern.length >= 2 && input.includes(pattern)) return 50 + pattern.length;
  return 0;
}

export function interpretAvatarInput(input: string, turnIndex = 0): AvatarInterpretation {
  const inputForms = forms(input);
  let best: { intent: AvatarIntent; score: number } | null = null;

  for (const intent of AVATAR_INTENTS) {
    let score = 0;
    for (const pattern of intent.patterns) {
      for (const pf of forms(pattern)) {
        for (const inf of inputForms) {
          score = Math.max(score, scoreForms(inf, pf));
        }
      }
    }
    if (score > 0 && (!best || score > best.score)) best = { intent, score };
  }

  if (!best) {
    return {
      intent: 'fallback',
      reply: AVATAR_FALLBACK,
      suggestions: DEFAULT_AVATAR_SUGGESTIONS,
      matched: false,
    };
  }

  const { intent } = best;
  return {
    intent: intent.id,
    reply: intent.replies[turnIndex % intent.replies.length],
    suggestions: intent.suggestions,
    matched: true,
  };
}
