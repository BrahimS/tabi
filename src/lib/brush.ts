export interface BrushPoint {
  x: number;
  y: number;
  p: number;
  t: number;
}

const clamp = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));
const easeOutCubic = (n: number) => 1 - Math.pow(1 - n, 3);
const easeInCubic = (n: number) => n * n * n;

/**
 * Width model for a sumi-style brush stroke.
 *
 * Pressure makes the belly of the stroke wider, speed makes it drier/thinner,
 * and completed strokes taper at the entry and release like a traditional
 * brush. `progress` is the segment position in the completed stroke (0..1);
 * omit it while drawing live, before the final stroke length is known.
 */
export function brushSegmentWidth(
  a: BrushPoint,
  b: BrushPoint,
  size: number,
  progress?: number,
): number {
  const pressure = clamp((a.p + b.p) / 2, 0.05, 1);
  const dt = Math.max(1, b.t - a.t);
  const distance = Math.hypot(b.x - a.x, b.y - a.y);
  const speed = distance / dt; // logical px/ms
  const speedFactor = clamp(1.12 - speed * 0.32, 0.52, 1.12);

  let width = size * (0.42 + pressure * 0.9) * speedFactor;

  if (progress !== undefined) {
    const entry = easeOutCubic(clamp(progress / 0.14, 0, 1));
    const release = easeInCubic(clamp((progress - 0.78) / 0.22, 0, 1));
    width *= (0.34 + entry * 0.66) * (1 - release * 0.72);
  }

  return clamp(width, 0.35, size * 1.65);
}

/** Exponential smoothing so pressure jitter does not make the ink edge noisy. */
export function smoothBrushWidth(previous: number | null, next: number): number {
  return previous === null ? next : previous * 0.68 + next * 0.32;
}
