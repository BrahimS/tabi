import Image from 'next/image';

export type AvatarMode = 'idle' | 'speaking' | 'listening' | 'thinking';
export type AvatarVariant = 'circle' | 'portrait';

export function AoiAvatar({
  mode,
  variant = 'circle',
}: {
  mode: AvatarMode;
  variant?: AvatarVariant;
}) {
  const portrait = variant === 'portrait';
  return (
    <div
      className={`relative shrink-0 ${
        portrait ? 'h-52 w-40 sm:h-80 sm:w-64' : 'h-44 w-44 sm:h-52 sm:w-52'
      }`}
    >
      <div
        className={`absolute overflow-hidden bg-cream transition duration-300 ${
          portrait ? 'inset-0 rounded-[2rem] shadow-2xl shadow-vermilion/15' : 'inset-1 rounded-full'
        } ${mode === 'speaking' ? 'aoi-speaking' : mode === 'idle' ? 'aoi-idle' : ''}`}
      >
        <Image
          src="/images/aoi.png"
          alt="Aoi, your Japanese tutor"
          width={352}
          height={470}
          priority
          draggable={false}
          className="h-full w-full select-none object-cover"
          style={{ objectPosition: portrait ? 'center top' : 'center 22%' }}
        />
        {mode === 'speaking' && (
          <div
            aria-hidden
            className={`absolute h-[11%] w-[16%] ${
              portrait ? 'left-[42%] top-[56.5%]' : 'left-[42%] top-[65.5%]'
            }`}
          >
            <svg viewBox="0 0 100 70" className="h-full w-full overflow-visible">
              <ellipse cx="50" cy="35" rx="50" ry="35" fill="#fdbf99" />
              <ellipse className="aoi-mouth-inner" cx="50" cy="35" rx="28" ry="10" fill="#6d2630" />
              <g className="aoi-lower-lip">
                <path
                  d="M22 35 C31 52 69 52 78 35 C68 43 32 43 22 35 Z"
                  fill="#f36b53"
                />
                <path
                  d="M33 43 C42 48 58 48 67 43"
                  fill="none"
                  stroke="#ff9079"
                  strokeLinecap="round"
                  strokeWidth="2.5"
                  opacity="0.45"
                />
              </g>
              <path
                d="M15 31 C26 19 39 22 50 30 C61 22 74 19 85 31 C74 35 61 34 50 32 C39 34 26 35 15 31 Z"
                fill="#f5654c"
              />
              <path
                d="M17 32 C33 36 67 36 83 32"
                fill="none"
                stroke="#c94d42"
                strokeLinecap="round"
                strokeWidth="1.6"
                opacity="0.5"
              />
            </svg>
          </div>
        )}
        <div
          aria-hidden
          className={`pointer-events-none absolute inset-0 bg-gradient-to-t ${
            portrait ? 'from-vermilion/15 via-transparent to-transparent' : 'from-transparent'
          }`}
        />
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 border-4 transition ${
          portrait ? 'rounded-[2rem]' : 'rounded-full'
        } ${
          mode === 'listening'
            ? 'animate-pulse border-vermilion/50'
            : mode === 'speaking'
              ? 'border-matcha/50'
              : mode === 'thinking'
                ? 'border-gold/50'
                : 'border-white/70'
        }`}
      />
      {mode === 'speaking' && (
        <div aria-hidden className="absolute -right-1 -top-1 flex h-8 w-8 items-center justify-center rounded-full border border-matcha/30 bg-white shadow-sm">
          <span className="aoi-wave h-2 w-1 rounded-full bg-matcha" />
          <span className="aoi-wave ml-0.5 h-3 w-1 rounded-full bg-matcha [animation-delay:120ms]" />
          <span className="aoi-wave ml-0.5 h-2 w-1 rounded-full bg-matcha [animation-delay:240ms]" />
        </div>
      )}
    </div>
  );
}
