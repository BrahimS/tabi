export type AvatarMode = 'idle' | 'speaking' | 'listening' | 'thinking';
export type AvatarVariant = 'circle' | 'portrait';

export interface AoiSpeechProgress {
  text: string;
  charIndex: number;
}
