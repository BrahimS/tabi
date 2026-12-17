import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir = '';
let exportProgress: typeof import('../data').exportProgress;
let importProgress: typeof import('../data').importProgress;
let getDb: typeof import('../db').getDb;
let userId = 0;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-test-'));
  process.env.TABI_DB_DIR = dir;
  // Import AFTER env is set so db.ts resolves the temp path.
  const data = await import('../data');
  const db = await import('../db');
  const auth = await import('../auth-store');
  exportProgress = data.exportProgress;
  importProgress = data.importProgress;
  getDb = db.getDb;
  const account = auth.createAccount('backup@example.com', auth.hashPassword('password123'), 'Backup');
  if (!account.ok) throw new Error(account.error);
  userId = account.user.id;
});

afterAll(() => {
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('backup round-trip', () => {
  it('exports empty state and restores it', () => {
    const b = exportProgress(userId);
    expect(b.format).toBe('tabi-backup');
    expect(b.version).toBe(1);
    expect(importProgress(userId, b).ok).toBe(true);
  });

  it('round-trips written rows', () => {
    const db = getDb();
    db.prepare(
      `INSERT INTO account_lesson_progress (user_id, lesson_id, status, best_accuracy, attempts, xp_earned)
       VALUES (?, 'u1-l1', 'completed', 0.92, 1, 20)`,
    ).run(userId);
    db.prepare(
      `INSERT INTO account_writing_practice (user_id, glyph, count, correct) VALUES (?, 'あ', 5, 4)`,
    ).run(userId);
    db.prepare(`UPDATE account_user_state SET xp = 42, streak = 3 WHERE user_id = ?`).run(userId);

    const b = JSON.parse(JSON.stringify(exportProgress(userId)));
    expect(b.tables.lesson_progress).toHaveLength(1);
    expect(b.user_state.xp).toBe(42);

    // Wipe, then restore.
    db.prepare('DELETE FROM account_lesson_progress WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM account_writing_practice WHERE user_id = ?').run(userId);
    db.prepare('UPDATE account_user_state SET xp = 0, streak = 0 WHERE user_id = ?').run(userId);

    expect(importProgress(userId, b).ok).toBe(true);
    const lp = db.prepare(`SELECT * FROM account_lesson_progress WHERE user_id = ?`).all(userId) as {
      status: string;
      xp_earned: number;
    }[];
    expect(lp).toHaveLength(1);
    expect(lp[0].status).toBe('completed');
    const us = db.prepare(`SELECT xp, streak FROM account_user_state WHERE user_id = ?`).get(userId) as {
      xp: number;
      streak: number;
    };
    expect(us.xp).toBe(42);
    expect(us.streak).toBe(3);
  });

  it('rejects non-backup JSON', () => {
    expect(importProgress(userId, { hello: 'world' }).ok).toBe(false);
    expect(importProgress(userId, 'not an object').ok).toBe(false);
    expect(importProgress(userId, { format: 'tabi-backup', version: 99 }).ok).toBe(false);
  });

  it('rejects rows with unknown columns (no injection)', () => {
    const b = exportProgress(userId);
    b.tables.writing_practice = [{ glyph: 'あ', 'evil_column; DROP TABLE x--': 1 }];
    expect(importProgress(userId, b).ok).toBe(false);
  });
});
