import { describe, expect, it } from 'vitest';
import { brushSegmentWidth, smoothBrushWidth } from '../brush';

const a = { x: 0, y: 0, p: 0.5, t: 0 };
const near = { x: 10, y: 0, p: 0.5, t: 20 };

describe('brush width model', () => {
  it('gets wider with pressure', () => {
    const light = brushSegmentWidth({ ...a, p: 0.2 }, { ...near, p: 0.2 }, 6);
    const heavy = brushSegmentWidth({ ...a, p: 0.9 }, { ...near, p: 0.9 }, 6);
    expect(heavy).toBeGreaterThan(light);
  });

  it('gets thinner when the brush moves quickly', () => {
    const slow = brushSegmentWidth(a, { ...near, t: 30 }, 6);
    const fast = brushSegmentWidth(a, { ...near, x: 30, t: 10 }, 6);
    expect(fast).toBeLessThan(slow);
  });

  it('tapers the entry and release of a completed stroke', () => {
    const entry = brushSegmentWidth(a, near, 6, 0.01);
    const middle = brushSegmentWidth(a, near, 6, 0.5);
    const release = brushSegmentWidth(a, near, 6, 0.99);
    expect(entry).toBeLessThan(middle);
    expect(release).toBeLessThan(middle);
  });

  it('smooths width jitter without changing the scale dramatically', () => {
    const smoothed = smoothBrushWidth(6, 9);
    expect(smoothed).toBeGreaterThan(6);
    expect(smoothed).toBeLessThan(9);
  });
});
