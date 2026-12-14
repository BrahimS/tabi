import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir = '';
let getPathStates: typeof import('../data').getPathStates;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-path-test-'));
  process.env.TABI_DB_DIR = dir;
  const data = await import('../data');
  getPathStates = data.getPathStates;
});

afterAll(() => {
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('getPathStates', () => {
  it('unlocks every lesson without marking progress complete', () => {
    const states = getPathStates();
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s.unlocked)).toBe(true);
    expect(states.every((s) => s.status === 'not_started')).toBe(true);
  });
});
