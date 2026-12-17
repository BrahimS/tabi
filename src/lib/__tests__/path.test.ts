import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir = '';
let getPathStates: typeof import('../data').getPathStates;
let userId = 0;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-path-test-'));
  process.env.TABI_DB_DIR = dir;
  const data = await import('../data');
  const auth = await import('../auth-store');
  getPathStates = data.getPathStates;
  const account = auth.createAccount('path@example.com', auth.hashPassword('password123'), 'Path');
  if (!account.ok) throw new Error(account.error);
  userId = account.user.id;
});

afterAll(() => {
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('getPathStates', () => {
  it('unlocks every lesson without marking progress complete', () => {
    const states = getPathStates(userId);
    expect(states.length).toBeGreaterThan(0);
    expect(states.every((s) => s.unlocked)).toBe(true);
    expect(states.every((s) => s.status === 'not_started')).toBe(true);
  });
});
