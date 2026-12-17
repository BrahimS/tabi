import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

const cookieMock = vi.hoisted(() => ({ token: '' }));

vi.mock('next/headers', () => ({
  cookies: async () => ({
    get: (name: string) =>
      name === 'tabi_session' && cookieMock.token
        ? { name, value: cookieMock.token }
        : undefined,
    set: () => undefined,
    delete: () => undefined,
  }),
}));

let dir = '';
let auth: typeof import('../auth-store');
let data: typeof import('../data');
let actions: typeof import('../actions');
let userId = 0;

beforeAll(async () => {
  dir = mkdtempSync(join(tmpdir(), 'tabi-actions-test-'));
  process.env.TABI_DB_DIR = dir;
  auth = await import('../auth-store');
  data = await import('../data');
  actions = await import('../actions');
  const account = auth.createAccount('actions@example.com', auth.hashPassword('password123'), 'Actions');
  if (!account.ok) throw new Error(account.error);
  userId = account.user.id;
  cookieMock.token = auth.createSessionRecord(userId).token;
});

afterAll(() => {
  cookieMock.token = '';
  delete process.env.TABI_DB_DIR;
  if (dir) rmSync(dir, { recursive: true, force: true });
});

describe('authenticated learning actions', () => {
  it('marks and completes a lesson, seeding the user review deck and XP', async () => {
    expect((await actions.markLessonStarted('u1-l1')).ok).toBe(true);
    expect(data.getPathStates(userId).find((s) => s.lessonId === 'u1-l1')?.status).toBe('in_progress');

    const result = await actions.completeLesson('u1-l1', 9, 10);
    expect(result.ok).toBe(true);
    expect(result.xpEarned).toBeGreaterThan(0);
    expect(data.getPathStates(userId).find((s) => s.lessonId === 'u1-l1')?.status).toBe('completed');
    expect(data.getUserState(userId).xp).toBe(result.xpEarned);
    expect(data.getDueCount(userId)).toBeGreaterThan(0);
  });

  it('grades a due review card for the signed-in user only', async () => {
    const [card] = data.getDueVocab(userId, 1);
    expect(card).toBeDefined();
    const before = data.getUserState(userId).xp;
    const result = await actions.submitReview(card.key, 'good');
    expect(result.ok).toBe(true);
    expect(data.getUserState(userId).xp).toBe(before + 2);
    expect(data.getVocabState(userId, card.key)?.reps).toBe(1);
  });

  it('records writing practice, dialogue completion, and trip sessions', async () => {
    expect((await actions.logWritingPractice('あ', true)).ok).toBe(true);
    expect(data.getWritingDeck(userId).hiragana.find((i) => i.glyph === 'あ')?.practiceCount).toBe(1);

    const dialogue = await actions.completeDialogue('ramen', 1);
    expect(dialogue.ok).toBe(true);
    expect(data.getDialogueStates(userId).get('ramen')?.completions).toBe(1);

    expect((await actions.logTripSession('restaurant', 60, 8, 10)).ok).toBe(true);
    expect(data.getStats(userId).tripSessions).toBe(1);
  });

  it('exports and re-imports the signed-in user backup', async () => {
    const exported = await actions.exportBackup();
    const beforeXp = data.getUserState(userId).xp;
    expect(exported).toContain('tabi-backup');
    expect((await actions.importBackup(exported)).ok).toBe(true);
    expect(data.getUserState(userId).xp).toBe(beforeXp);
  });
});
