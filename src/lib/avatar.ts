import { normKana, romajiToKana } from './speech';

export interface AvatarLine {
  kana: string;
  romaji: string;
  meaning: string;
}

export type TutorTone = 'soft' | 'balanced' | 'strict';
export type TutorScenario = 'free' | 'restaurant' | 'station' | 'hotel' | 'shopping';

export interface PronunciationFeedback {
  score: number;
  label: 'clear' | 'understandable' | 'unclear';
  note: string;
}

export interface TutorFeedback {
  verdict: 'excellent' | 'good' | 'needs-work' | 'unclear';
  corrected?: string;
  scriptForm?: string;
  explanation: string;
  encouragement: string;
  pronunciation?: PronunciationFeedback;
}

export interface AvatarInterpretation {
  intent: string;
  reply: AvatarLine;
  suggestions: string[];
  matched: boolean;
  feedback: TutorFeedback;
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

export const TUTOR_SCENARIOS: {
  id: TutorScenario;
  label: string;
  japanese: string;
  opening: AvatarLine;
  suggestions: string[];
}[] = [
  {
    id: 'free',
    label: 'Free talk',
    japanese: '自由会話',
    opening: AVATAR_OPENING,
    suggestions: DEFAULT_AVATAR_SUGGESTIONS,
  },
  {
    id: 'restaurant',
    label: 'Restaurant',
    japanese: 'レストラン',
    opening: {
      kana: 'いらっしゃいませ！今日は何を食べたいですか？',
      romaji: 'irasshaimase! kyō wa nani o tabetai desu ka?',
      meaning: 'Welcome! What would you like to eat today?',
    },
    suggestions: ['ラーメンが食べたいです', '寿司をお願いします', 'いくらですか？', 'お会計をお願いします'],
  },
  {
    id: 'station',
    label: 'Station',
    japanese: '駅',
    opening: {
      kana: 'ここは東京駅です。どこへ行きたいですか？',
      romaji: 'koko wa Tōkyō-eki desu. doko e ikitai desu ka?',
      meaning: 'This is Tokyo Station. Where do you want to go?',
    },
    suggestions: ['京都へ行きたいです', '切符を一枚ください', 'ホームはどこですか？', 'いくらですか？'],
  },
  {
    id: 'hotel',
    label: 'Hotel',
    japanese: 'ホテル',
    opening: {
      kana: 'こんばんは。チェックインですか？お名前を教えてください。',
      romaji: 'konbanwa. chekku-in desu ka? onamae o oshiete kudasai.',
      meaning: 'Good evening. Are you checking in? Please tell me your name.',
    },
    suggestions: ['チェックインをお願いします', '部屋のキーをください', '朝ごはんは何時ですか？', 'ありがとうございます'],
  },
  {
    id: 'shopping',
    label: 'Shopping',
    japanese: '買い物',
    opening: {
      kana: '何かお探しですか？サイズもありますよ。',
      romaji: 'nanika osagashi desu ka? saizu mo arimasu yo.',
      meaning: 'Are you looking for something? We have sizes too.',
    },
    suggestions: ['Mサイズはありますか？', 'これをください', 'いくらですか？', 'カードで払えますか？'],
  },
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
      {
        kana: '元気ですよ。あなたは今日どうですか？',
        romaji: 'genki desu yo. anata wa kyō dō desu ka?',
        meaning: "I'm well. How are you today?",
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
      {
        kana: 'こんにちは！今日はどんな日本語を練習したいですか？',
        romaji: 'konnichiwa! kyō wa donna nihongo o renshū shitai desu ka?',
        meaning: 'Hello! What kind of Japanese would you like to practice today?',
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
    id: 'tired',
    patterns: ['疲れ', 'つかれ', 'tired'],
    replies: [
      {
        kana: 'お疲れさまです。少し休みましょうか？',
        romaji: 'otsukaresama desu. sukoshi yasumimashō ka?',
        meaning: 'You must be tired. Shall we rest a little?',
      },
    ],
    suggestions: ['はい、少し休みます', '大丈夫です', 'ありがとうございます'],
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
    patterns: ['食べ', 'たべ', 'ラーメン', 'らーめん', '寿司', 'すし', 'お腹', 'おなか', 'お会計', 'おかいけい', 'eat', 'food', 'hungry', 'ramen', 'sushi'],
    replies: [
      {
        kana: 'いいですね！日本ではラーメンと寿司が人気です。何を食べたいですか？',
        romaji: 'ii desu ne! Nihon de wa rāmen to sushi ga ninki desu. nani o tabetai desu ka?',
        meaning: 'Nice! Ramen and sushi are popular in Japan. What do you want to eat?',
      },
      {
        kana: 'おいしそうですね。飲み物はどうしますか？',
        romaji: 'oishisō desu ne. nomimono wa dō shimasu ka?',
        meaning: 'That sounds delicious. What will you have to drink?',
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
      {
        kana: 'いい旅になりますね。いつ日本へ行きますか？',
        romaji: 'ii tabi ni narimasu ne. itsu Nihon e ikimasu ka?',
        meaning: 'It will be a good trip. When are you going to Japan?',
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
    id: 'ticket',
    patterns: ['切符', 'きっぷ', 'ホーム', 'ほーむ', 'ticket', 'platform'],
    replies: [
      {
        kana: '京都まで一枚ですね。二千円です。ホームは三番です。',
        romaji: 'Kyōto made ichimai desu ne. nisen-en desu. hōmu wa san-ban desu.',
        meaning: 'One ticket to Kyoto. It is 2,000 yen. The platform is number 3.',
      },
    ],
    suggestions: ['ありがとうございます', 'ホームはどこですか？', 'カードで払えますか？'],
  },
  {
    id: 'time',
    patterns: ['何時', 'なんじ', '朝ごはん', 'あさごはん', '時間', 'じかん', 'time', 'breakfast'],
    replies: [
      {
        kana: '朝ごはんは七時から九時までです。',
        romaji: 'asagohan wa shichi-ji kara ku-ji made desu.',
        meaning: 'Breakfast is from 7 to 9 AM.',
      },
    ],
    suggestions: ['ありがとうございます', 'チェックインをお願いします', '部屋は静かですか？'],
  },
  {
    id: 'payment',
    patterns: ['カード', 'かーど', '払', 'はら', '現金', 'げんきん', 'card', 'cash', 'pay'],
    replies: [
      {
        kana: 'はい、カードでも現金でも大丈夫です。',
        romaji: 'hai, kādo demo genkin demo daijōbu desu.',
        meaning: 'Yes, either card or cash is fine.',
      },
    ],
    suggestions: ['カードでお願いします', '現金で払います', 'ありがとうございます'],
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
      {
        kana: 'この道をまっすぐです。五分ぐらいかかります。',
        romaji: 'kono michi o massugu desu. go-fun gurai kakarimasu.',
        meaning: 'Go straight along this road. It takes about five minutes.',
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
    id: 'hotel',
    patterns: ['ホテル', 'ほてる', 'チェックイン', 'ちぇっくいん', '部屋', 'へや', 'hotel', 'check in', 'room'],
    replies: [
      {
        kana: 'チェックインは三時からです。予約のお名前を教えてください。',
        romaji: 'chekku-in wa san-ji kara desu. yoyaku no onamae o oshiete kudasai.',
        meaning: 'Check-in is from 3 PM. Please tell me the name on the reservation.',
      },
    ],
    suggestions: ['チェックインをお願いします', '朝ごはんは何時ですか？', '部屋は静かですか？'],
  },
  {
    id: 'shopping',
    patterns: ['買い物', 'かいもの', 'サイズ', 'さいず', '色', 'いろ', '店', 'みせ', 'これを', 'shopping', 'size', 'shirt'],
    replies: [
      {
        kana: 'はい、サイズがあります。Mサイズを試してみますか？',
        romaji: 'hai, saizu ga arimasu. M saizu o tameshite mimasu ka?',
        meaning: 'Yes, we have sizes. Would you like to try a medium?',
      },
    ],
    suggestions: ['Mサイズをお願いします', 'いくらですか？', 'カードで払えますか？'],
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

const CORRECTION_RULES: {
  wrong: string;
  corrected: string;
  explanation: string;
  exact?: boolean;
}[] = [
  {
    wrong: '日本行きたいです',
    corrected: '日本へ行きたいです',
    explanation: 'Use the particle へ before 行きたいです when Japan is the destination.',
  },
  {
    wrong: 'ラーメン食べたい',
    corrected: 'ラーメンを食べたいです',
    explanation: 'Use を after the thing you eat: ラーメンを食べたいです。',
  },
  {
    wrong: '寿司食べたい',
    corrected: '寿司を食べたいです',
    explanation: 'Use を after the thing you eat: 寿司を食べたいです。',
  },
  {
    wrong: '日本語勉強しています',
    corrected: '日本語を勉強しています',
    explanation: 'Use を after 日本語 because it is the object of 勉強しています。',
  },
  {
    wrong: '駅どこですか',
    corrected: '駅はどこですか',
    explanation: 'Use は to mark 駅 as the topic of the question.',
  },
  {
    wrong: 'ホームどこですか',
    corrected: 'ホームはどこですか',
    explanation: 'Use は to mark ホーム as the topic of the question.',
  },
  {
    wrong: '私元気です',
    corrected: '私は元気です',
    explanation: 'Use は after 私 when introducing yourself as the topic.',
  },
  {
    wrong: 'トイレどこですか',
    corrected: 'トイレはどこですか',
    explanation: 'Use は to mark トイレ as the topic of the question.',
  },
  {
    wrong: 'ホテルどこですか',
    corrected: 'ホテルはどこですか',
    explanation: 'Use は to mark ホテル as the topic of the question.',
  },
  {
    wrong: 'これいくらですか',
    corrected: 'これはいくらですか',
    explanation: 'Use は after これ when asking about its price.',
  },
  {
    wrong: '水ください',
    corrected: '水をください',
    explanation: 'Use を after the thing you are requesting: 水をください。',
  },
  {
    wrong: '切符ください',
    corrected: '切符をください',
    explanation: 'Use を after the thing you are requesting: 切符をください。',
  },
  {
    wrong: 'これください',
    corrected: 'これをください',
    explanation: 'Use を after これ when it is the thing you want.',
  },
  {
    wrong: '私は元気',
    corrected: '私は元気です',
    explanation: 'Polite beginner sentences usually end with です.',
    exact: true,
  },
];

const NATURAL_STANDALONE = new Set(
  [
    'こんにちは',
    'こんばんは',
    'おはよう',
    'おはようございます',
    'はじめまして',
    'ありがとう',
    'ありがとうございます',
    'さようなら',
    'じゃあね',
    'おやすみなさい',
    'はい',
    'いいえ',
    'うん',
    '大丈夫です',
  ].map(compact),
);

function mostlyLatin(input: string): boolean {
  const letters = (input.match(/[a-z]/gi) ?? []).length;
  const japanese = (input.match(/[ぁ-んァ-ヶ一-龯]/g) ?? []).length;
  return letters > 0 && letters >= japanese * 2;
}

function latinToKanaScript(input: string): string {
  return input
    .normalize('NFKC')
    .toLowerCase()
    .split(/[^a-z']+/)
    .filter(Boolean)
    .map((word) => {
      if (word === 'wa') return 'は';
      if (word === 'e') return 'へ';
      if (word === 'o') return 'を';
      return romajiToKana(word);
    })
    .join('');
}

function pronunciationFeedback(
  confidence: number | null | undefined,
  tone: TutorTone,
): PronunciationFeedback | undefined {
  if (confidence === null || confidence === undefined || !Number.isFinite(confidence)) return undefined;
  const base = confidence <= 1 ? confidence * 100 : confidence;
  const adjusted = Math.max(0, Math.min(100, Math.round(base + (tone === 'soft' ? 5 : tone === 'strict' ? -8 : 0))));
  const label = adjusted >= 82 ? 'clear' : adjusted >= 60 ? 'understandable' : 'unclear';
  const note =
    label === 'clear'
      ? 'Very understandable. Keep the same rhythm.'
      : label === 'understandable'
        ? 'Understandable — slow down slightly and separate each word.'
        : 'Hard to recognize. Try a shorter phrase and finish each vowel clearly.';
  return { score: adjusted, label, note };
}

function buildTutorFeedback(
  input: string,
  matched: boolean,
  tone: TutorTone,
  confidence?: number | null,
): TutorFeedback {
  const tight = compact(input);
  const rule = CORRECTION_RULES.find((r) =>
    r.exact ? tight === r.wrong : tight.includes(r.wrong),
  );
  const latin = mostlyLatin(input);
  const scriptForm = latin && matched ? latinToKanaScript(input) : '';
  let verdict: TutorFeedback['verdict'];
  let explanation: string;
  let encouragement: string;

  if (rule) {
    verdict = 'needs-work';
    explanation = rule.explanation;
    encouragement =
      tone === 'soft'
        ? 'Very close — one small particle makes this much more natural.'
        : tone === 'strict'
          ? 'Correct this form, then repeat the full sentence aloud.'
          : 'Good attempt — this small correction makes it natural.';
  } else if (!matched) {
    verdict = tone === 'soft' ? 'needs-work' : 'unclear';
    explanation =
      'I could not place this in beginner travel Japanese yet. Try a shorter sentence or use one of the prompts.';
    encouragement =
      tone === 'strict'
        ? 'Use a simpler subject–object–verb pattern.'
        : 'No judgement — short simple sentences are exactly how fluency starts.';
  } else if (latin && scriptForm.length >= 4) {
    verdict = 'good';
    explanation = 'I understood the romaji. For stronger reading recall, try the kana form too.';
    encouragement =
      tone === 'strict'
        ? 'Now write or say it in Japanese script.'
        : 'Nice — romaji is fine while starting, and kana will make it stick.';
  } else {
    const politeEnding = /(です|ます|でした|ました|ません|ませんでした|ください|か|ですね|ですよ)$/.test(tight);
    const natural = politeEnding || NATURAL_STANDALONE.has(tight);
    const short = tight.length < 6;
    verdict = natural && !(tone === 'strict' && short) ? 'excellent' : 'good';
    explanation = natural
      ? 'This is understandable and appropriate for this conversation.'
      : 'Understandable, but it sounds incomplete or casual. For polite travel Japanese, try ending with です or ます.';
    encouragement = natural
      ? tone === 'soft'
        ? 'Excellent — that sounded natural. Keep going!'
        : tone === 'strict'
          ? 'Correct. Now extend it with one more detail.'
          : 'Nice Japanese — clear and natural for this level.'
      : tone === 'strict'
        ? 'Make it a complete polite sentence before continuing.'
        : 'Good communication — now make it a little more complete.';
  }

  return {
    verdict,
    corrected: rule?.corrected,
    scriptForm: scriptForm.length >= 4 ? scriptForm : undefined,
    explanation,
    encouragement,
    pronunciation: pronunciationFeedback(confidence, tone),
  };
}

export function interpretAvatarInput(
  input: string,
  turnIndex = 0,
  options: { tone?: TutorTone; confidence?: number | null; scenario?: TutorScenario } = {},
): AvatarInterpretation {
  const tone = options.tone ?? 'balanced';
  const scenarioMeta = TUTOR_SCENARIOS.find((s) => s.id === options.scenario) ?? TUTOR_SCENARIOS[0];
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
      suggestions: scenarioMeta.suggestions,
      matched: false,
      feedback: buildTutorFeedback(input, false, tone, options.confidence),
    };
  }

  const { intent } = best;
  return {
    intent: intent.id,
    reply: intent.replies[turnIndex % intent.replies.length],
    suggestions: intent.suggestions,
    matched: true,
    feedback: buildTutorFeedback(input, true, tone, options.confidence),
  };
}
