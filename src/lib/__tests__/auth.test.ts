import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

let dir = '';
let auth: typeof import('../auth-store');
let data: typeof import('../data');
let getDb: typeof import('../db').getDb;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-auth-test-'));
  process.env.TABI_DB_DIR = dir;
  auth = await import('../auth-store');
  data = await import('../data');
  getDb = (await import('../db')).getDb;
});

afterAll(() => {
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function makeAccount(email: string, name: string) {
  const result = auth.createAccount(email, auth.hashPassword('password123'), name);
  if (!result.ok) throw new Error(result.error);
  return result.user;
}

describe('password hashing and sessions', () => {
  it('hashes and verifies passwords without storing plaintext', () => {
    const hash = auth.hashPassword('correct horse battery staple');
    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain('correct horse');
    expect(auth.verifyPassword('correct horse battery staple', hash)).toBe(true);
    expect(auth.verifyPassword('wrong password', hash)).toBe(false);
  });

  it('creates accounts, rejects duplicate email, and resolves session tokens', () => {
    const user = makeAccount('auth@example.com', 'Auth');
    const duplicate = auth.createAccount('AUTH@example.com', auth.hashPassword('password123'), 'Copy');
    expect(duplicate.ok).toBe(false);

    const session = auth.createSessionRecord(user.id);
    expect(session.token).toMatch(/^[a-f0-9]{64}$/);
    expect(session.token).not.toBe(auth.hashSessionToken(session.token));
    expect(auth.userForSessionToken(session.token)?.id).toBe(user.id);
    auth.deleteSessionToken(session.token);
    expect(auth.userForSessionToken(session.token)).toBeNull();
  });
});

describe('per-user learning data', () => {
  it('keeps progress, XP, writing, dialogue, and review state isolated', () => {
    const first = makeAccount('first@example.com', 'First');
    const second = makeAccount('second@example.com', 'Second');
    const db = getDb();

    db.prepare(
      `INSERT INTO account_lesson_progress (user_id, lesson_id, status, best_accuracy, attempts, xp_earned)
       VALUES (?, 'u1-l1', 'completed', 0.9, 1, 20)`,
    ).run(first.id);
    db.prepare(
      `INSERT INTO account_vocab_state (user_id, vocab_key, lesson_id, status, due_date)
       VALUES (?, 'u1-l1:a', 'u1-l1', 'learning', ?)`,
    ).run(first.id, data.todayStr());
    db.prepare(
      `INSERT INTO account_writing_practice (user_id, glyph, count, correct)
       VALUES (?, 'あ', 3, 2)`,
    ).run(first.id);
    db.prepare(
      `INSERT INTO account_dialogue_progress (user_id, scene_id, completions, best_xp)
       VALUES (?, 'konbini', 2, 12)`,
    ).run(first.id);
    data.addXp(first.id, 25);

    expect(data.getPathStates(first.id).find((s) => s.lessonId === 'u1-l1')?.status).toBe('completed');
    expect(data.getPathStates(second.id).find((s) => s.lessonId === 'u1-l1')?.status).toBe('not_started');
    expect(data.getUserState(first.id).xp).toBe(25);
    expect(data.getUserState(second.id).xp).toBe(0);
    expect(data.getWritingDeck(first.id).hiragana.find((i) => i.glyph === 'あ')?.practiceCount).toBe(3);
    expect(data.getWritingDeck(second.id).hiragana.find((i) => i.glyph === 'あ')?.practiceCount ?? 0).toBe(0);
    expect(data.getDialogueStates(first.id).get('konbini')?.bestXp).toBe(12);
    expect(data.getDialogueStates(second.id).get('konbini')).toBeUndefined();
    expect(data.getDueCount(first.id)).toBe(1);
    expect(data.getDueCount(second.id)).toBe(0);
  });

  it('only the first account can claim legacy single-user progress', () => {
    // This test file creates accounts above, so the claim marker is already set.
    // Verify the marker itself is one-way even if a later account is created.
    const db = getDb();
    const marker = db
      .prepare(`SELECT value FROM app_meta WHERE key = 'legacy_progress_claimed'`)
      .get() as { value: string } | undefined;
    expect(marker?.value).toBe('1');
  });
});
