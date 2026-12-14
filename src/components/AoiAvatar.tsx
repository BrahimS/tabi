import Image from 'next/image';

export type AvatarMode = 'idle' | 'speaking' | 'listening' | 'thinking';

export function AoiAvatar({ mode }: { mode: AvatarMode }) {
  return (
    <div className="relative h-44 w-44 shrink-0 sm:h-52 sm:w-52">
      <div
        className={`absolute inset-1 overflow-hidden rounded-full bg-cream transition duration-300 ${
          mode === 'speaking' ? 'aoi-speaking' : ''
        }`}
      >
        <Image
          src="/images/aoi.png"
          alt="Aoi, your Japanese conversation partner"
          width={352}
          height={470}
          priority
          draggable={false}
          className="h-full w-full select-none object-cover"
          style={{ objectPosition: 'center 22%' }}
        />
        {mode === 'speaking' && (
          <div aria-hidden className="absolute left-[42%] top-[65.5%] h-[11%] w-[16%]">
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
      </div>
      <div
        aria-hidden
        className={`pointer-events-none absolute inset-0 rounded-full border-4 transition ${
          mode === 'listening'
            ? 'animate-pulse border-vermilion/50'
            : mode === 'speaking'
              ? 'border-matcha/50'
              : mode === 'thinking'
                ? 'border-gold/50'
                : 'border-line'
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
