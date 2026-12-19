'use client';

import Image from 'next/image';
import { useCallback, useState } from 'react';
import type { TutorScenario } from '@/lib/avatar';
import type { AvatarMode, AvatarVariant, AoiSpeechProgress } from '@/lib/avatar-ui';
import { mouthShapeAt, type MouthShape } from '@/lib/lip-sync';
import { AoiAvatar3D } from './AoiAvatar3D';

export type { AvatarMode, AvatarVariant, AoiSpeechProgress };

const MOUTH_GEOMETRY: Record<
  MouthShape,
  { rx: number; ry: number; teeth: number; tongue: number }
> = {
  closed: { rx: 0, ry: 0, teeth: 0, tongue: 0 },
  a: { rx: 31, ry: 19, teeth: 0.38, tongue: 0.72 },
  i: { rx: 36, ry: 7, teeth: 0.78, tongue: 0.18 },
  u: { rx: 15, ry: 10, teeth: 0, tongue: 0.2 },
  e: { rx: 29, ry: 12, teeth: 0.52, tongue: 0.42 },
  o: { rx: 21, ry: 16, teeth: 0.12, tongue: 0.55 },
};

function expressionFor(mode: AvatarMode, mouthShape: MouthShape) {
  const emphasis = mouthShape === 'a' || mouthShape === 'o' ? -1 : 0;
  if (mode === 'thinking') {
    return { leftBrow: -4, rightBrow: -1, blush: 0.08 };
  }
  if (mode === 'listening') {
    return { leftBrow: -3, rightBrow: -3, blush: 0.14 };
  }
  if (mode === 'speaking') {
    return { leftBrow: emphasis, rightBrow: emphasis, blush: 0.1 };
  }
  return { leftBrow: 0, rightBrow: 0, blush: 0.08 };
}

function FaceExpression({ mode, mouthShape }: { mode: AvatarMode; mouthShape: MouthShape }) {
  const expression = expressionFor(mode, mouthShape);

  return (
    <svg
      aria-hidden
      viewBox="0 0 256 320"
      className="pointer-events-none absolute inset-0 h-full w-full"
    >
      <ellipse
        cx="79"
        cy="174"
        rx="20"
        ry="8"
        fill="#ff8f7d"
        opacity={expression.blush}
        className="transition-opacity duration-300"
      />
      <ellipse
        cx="177"
        cy="174"
        rx="20"
        ry="8"
        fill="#ff8f7d"
        opacity={expression.blush * 0.9}
        className="transition-opacity duration-300"
      />
      <path
        d="M62 122 C75 112 95 113 107 121"
        fill="none"
        stroke="#2b1715"
        strokeLinecap="round"
        strokeWidth="4"
        opacity="0.75"
        className="aoi-brow"
        style={{ transform: `translateY(${expression.leftBrow}px)` }}
      />
      <path
        d="M149 121 C161 113 181 112 194 122"
        fill="none"
        stroke="#2b1715"
        strokeLinecap="round"
        strokeWidth="4"
        opacity="0.75"
        className="aoi-brow"
        style={{ transform: `translateY(${expression.rightBrow}px)` }}
      />

      <g className="aoi-eyelid">
        <path
          d="M59 131 C70 124 97 125 110 139 C105 155 74 158 59 144 Z"
          fill="#ffc39d"
        />
        <path
          d="M64 143 C76 149 94 149 106 141"
          fill="none"
          stroke="#4b241d"
          strokeLinecap="round"
          strokeWidth="2.2"
          opacity="0.75"
        />
      </g>
      <g className="aoi-eyelid aoi-eyelid-right">
        <path
          d="M146 139 C159 125 186 124 197 131 C201 139 196 153 182 156 C166 159 150 152 146 139 Z"
          fill="#ffc39d"
        />
        <path
          d="M150 141 C162 149 180 149 192 143"
          fill="none"
          stroke="#4b241d"
          strokeLinecap="round"
          strokeWidth="2.2"
          opacity="0.75"
        />
      </g>
    </svg>
  );
}

function AoiAvatar2D({
  mode,
  variant = 'circle',
  speech = null,
}: {
  mode: AvatarMode;
  variant?: AvatarVariant;
  speech?: AoiSpeechProgress | null;
}) {
  const portrait = variant === 'portrait';
  const mouthShape =
    mode === 'speaking' ? mouthShapeAt(speech?.text ?? '', speech?.charIndex ?? -1) : 'closed';
  const mouth = MOUTH_GEOMETRY[mouthShape];
  const mouthScaleX = Math.max(mouth.rx / 31, 0.15);
  const mouthScaleY = Math.max(mouth.ry / 19, 0.15);

  return (
    <div
      className={`relative shrink-0 ${
        portrait ? 'h-52 w-40 sm:h-80 sm:w-64' : 'h-44 w-44 sm:h-52 sm:w-52'
      }`}
    >
      <div
        className={`absolute overflow-hidden bg-cream transition duration-300 ${
          portrait ? 'inset-0 rounded-[2rem] shadow-2xl shadow-vermilion/15' : 'inset-1 rounded-full'
        }`}
      >
        <div className="absolute inset-0">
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
          {portrait && <FaceExpression mode={mode} mouthShape={mouthShape} />}
          {mode === 'speaking' && (
            <div
              aria-hidden
              className={`absolute ${
                portrait
                  ? 'left-[40%] top-[56%] h-[13%] w-[20%]'
                  : 'left-[41%] top-[64.5%] h-[11%] w-[18%]'
              }`}
            >
              <svg viewBox="0 0 100 70" className="h-full w-full overflow-visible">
                <ellipse cx="50" cy="35" rx="50" ry="35" fill="#ffc39d" />
                {mouthShape === 'closed' ? (
                  <>
                    <path
                      d="M23 32 C32 25 42 26 50 31 C58 26 68 25 77 32 C68 37 58 36 50 34 C42 36 32 37 23 32 Z"
                      fill="#f5654c"
                    />
                    <path
                      d="M27 36 C38 40 62 40 73 36"
                      fill="none"
                      stroke="#b9453e"
                      strokeLinecap="round"
                      strokeWidth="2.8"
                    />
                    <path
                      d="M31 42 C40 47 60 47 69 42"
                      fill="none"
                      stroke="#ef765f"
                      strokeLinecap="round"
                      strokeWidth="2.4"
                      opacity="0.7"
                    />
                  </>
                ) : (
                  <g
                    className="aoi-mouth-shape"
                    style={{
                      transform: `translate(50px 37px) scale(${mouthScaleX}, ${mouthScaleY}) translate(-50px -37px)`,
                    }}
                  >
                    <ellipse cx="50" cy="37" rx="31" ry="19" fill="#6d2630" />
                    <ellipse
                      cx="50"
                      cy="30"
                      rx="22"
                      ry="4"
                      fill="#fff8f0"
                      opacity={mouth.teeth}
                      className="transition-opacity duration-75"
                    />
                    <ellipse
                      cx="50"
                      cy="45"
                      rx="15"
                      ry="5"
                      fill="#d94a4a"
                      opacity={mouth.tongue}
                      className="transition-opacity duration-75"
                    />
                    <path
                      d="M15 31 C26 19 39 22 50 30 C61 22 74 19 85 31"
                      fill="none"
                      stroke="#f5654c"
                      strokeLinecap="round"
                      strokeWidth="5"
                    />
                    <path
                      d="M25 44 C35 52 65 52 75 44"
                      fill="none"
                      stroke="#f36b53"
                      strokeLinecap="round"
                      strokeWidth="4"
                    />
                  </g>
                )}
              </svg>
            </div>
          )}
        </div>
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
            ? 'border-vermilion/50'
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

export function AoiAvatar({
  mode,
  variant = 'circle',
  speech = null,
  scenario = 'free',
}: {
  mode: AvatarMode;
  variant?: AvatarVariant;
  speech?: AoiSpeechProgress | null;
  scenario?: TutorScenario;
}) {
  const [fallback, setFallback] = useState(false);
  const showFallback = useCallback(() => setFallback(true), []);

  if (variant === 'portrait' && !fallback) {
    return (
      <AoiAvatar3D
        mode={mode}
        scenario={scenario}
        speech={speech}
        onUnavailable={showFallback}
      />
    );
  }

  return <AoiAvatar2D mode={mode} variant={variant} speech={speech} />;
}
