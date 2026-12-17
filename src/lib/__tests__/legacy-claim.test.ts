import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir = '';
let auth: typeof import('../auth-store');
let data: typeof import('../data');
let getDb: typeof import('../db').getDb;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-legacy-test-'));
  process.env.TABI_DB_DIR = dir;
  auth = await import('../auth-store');
  data = await import('../data');
  getDb = (await import('../db')).getDb;
});

afterAll(() => {
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('legacy progress migration', () => {
  it('copies pre-auth progress into the first account only', () => {
    const db = getDb();
    db.prepare(
      `INSERT INTO lesson_progress (lesson_id, status, best_accuracy, attempts, xp_earned)
       VALUES ('u1-l1', 'completed', 0.95, 2, 40)`,
    ).run();
    db.prepare(
      `INSERT INTO vocab_state (vocab_key, lesson_id, status, due_date)
       VALUES ('u1-l1:a', 'u1-l1', 'learning', ?)`,
    ).run(data.todayStr());
    db.prepare(`UPDATE user_state SET xp = 77, streak = 4 WHERE id = 1`).run();

    const first = auth.createAccount('owner@example.com', auth.hashPassword('password123'), 'Owner');
    const second = auth.createAccount('other@example.com', auth.hashPassword('password123'), 'Other');
    if (!first.ok || !second.ok) throw new Error('account setup failed');

    expect(data.getPathStates(first.user.id).find((s) => s.lessonId === 'u1-l1')?.status).toBe('completed');
    expect(data.getUserState(first.user.id).xp).toBe(77);
    expect(data.getDueCount(first.user.id)).toBe(1);

    expect(data.getPathStates(second.user.id).find((s) => s.lessonId === 'u1-l1')?.status).toBe('not_started');
    expect(data.getUserState(second.user.id).xp).toBe(0);
    expect(data.getDueCount(second.user.id)).toBe(0);
  });
});
