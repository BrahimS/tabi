import { createHash, randomBytes } from 'node:crypto';
import { getDb, type Db } from './db';
export { hashPassword, verifyPassword } from './password';

export interface AuthUser {
  id: number;
  email: string;
  displayName: string;
  createdAt: string;
}

const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30;

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function hashSessionToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

function toAuthUser(row: {
  id: number;
  email: string;
  display_name: string;
  created_at: string;
}): AuthUser {
  return {
    id: row.id,
    email: row.email,
    displayName: row.display_name,
    createdAt: row.created_at,
  };
}

export function ensureAccountRows(db: Db, userId: number, displayName = '') {
  db.prepare(
    `INSERT OR IGNORE INTO account_profile (user_id, display_name) VALUES (?, ?)`,
  ).run(userId, displayName);
  db.prepare('INSERT OR IGNORE INTO account_user_state (user_id) VALUES (?)').run(userId);
}

function copyLegacyRows(db: Db, userId: number) {
  const legacyProfile = db
    .prepare('SELECT * FROM profile WHERE id = 1')
    .get() as
    | {
        display_name: string;
        level: string;
        goal: string;
        daily_goal_xp: number;
        motivation: string;
        created_at: string;
      }
    | undefined;
  if (legacyProfile) {
    db.prepare(
      `UPDATE account_profile SET
         display_name = CASE WHEN ? != '' THEN ? ELSE display_name END,
         level = ?, goal = ?, daily_goal_xp = ?, motivation = ?, created_at = ?
       WHERE user_id = ?`,
    ).run(
      legacyProfile.display_name,
      legacyProfile.display_name,
      legacyProfile.level,
      legacyProfile.goal,
      legacyProfile.daily_goal_xp,
      legacyProfile.motivation,
      legacyProfile.created_at,
      userId,
    );
  }

  const legacyState = db
    .prepare('SELECT xp, streak, last_active_date FROM user_state WHERE id = 1')
    .get() as { xp: number; streak: number; last_active_date: string | null } | undefined;
  if (legacyState) {
    db.prepare(
      `UPDATE account_user_state SET xp = ?, streak = ?, last_active_date = ? WHERE user_id = ?`,
    ).run(legacyState.xp, legacyState.streak, legacyState.last_active_date, userId);
  }

  db.prepare(
    `INSERT OR IGNORE INTO account_lesson_progress
       (user_id, lesson_id, status, best_accuracy, attempts, xp_earned, completed_at, updated_at)
     SELECT ?, lesson_id, status, best_accuracy, attempts, xp_earned, completed_at, updated_at
     FROM lesson_progress`,
  ).run(userId);
  db.prepare(
    `INSERT OR IGNORE INTO account_vocab_state
       (user_id, vocab_key, lesson_id, status, ease, interval_days, due_date, reps, lapses, last_reviewed, updated_at)
     SELECT ?, vocab_key, lesson_id, status, ease, interval_days, due_date, reps, lapses, last_reviewed, updated_at
     FROM vocab_state`,
  ).run(userId);
  db.prepare(
    `INSERT INTO account_quiz_attempts (user_id, lesson_id, correct, total, xp_earned, created_at)
     SELECT ?, lesson_id, correct, total, xp_earned, created_at FROM quiz_attempts`,
  ).run(userId);
  db.prepare(
    `INSERT OR IGNORE INTO account_writing_practice (user_id, glyph, count, correct, last_practiced)
     SELECT ?, glyph, count, correct, last_practiced FROM writing_practice`,
  ).run(userId);
  db.prepare(
    `INSERT OR IGNORE INTO account_dialogue_progress
       (user_id, scene_id, completions, best_xp, best_mistakes, last_played)
     SELECT ?, scene_id, completions, best_xp, best_mistakes, last_played FROM dialogue_progress`,
  ).run(userId);
  db.prepare(
    `INSERT INTO account_xp_events (user_id, amount, created_at)
     SELECT ?, amount, created_at FROM xp_events`,
  ).run(userId);
  db.prepare(
    `INSERT INTO account_trip_sessions (user_id, scenario, duration_s, score, answered, created_at)
     SELECT ?, scenario, duration_s, score, answered, created_at FROM trip_sessions`,
  ).run(userId);
}

/** The first account inherits the pre-auth single-user progress, once only. */
export function claimLegacyData(db: Db, userId: number) {
  const claimed = db
    .prepare(`SELECT value FROM app_meta WHERE key = 'legacy_progress_claimed'`)
    .get() as { value: string } | undefined;
  if (claimed?.value === '1') return;
  copyLegacyRows(db, userId);
  db.prepare(
    `INSERT OR REPLACE INTO app_meta (key, value) VALUES ('legacy_progress_claimed', '1')`,
  ).run();
}

export function createAccount(
  email: string,
  passwordHash: string,
  displayName: string,
): { ok: true; user: AuthUser } | { ok: false; error: string } {
  const normalizedEmail = normalizeEmail(email);
  const db = getDb();
  db.exec('BEGIN');
  try {
    db.prepare(
      `INSERT INTO users (email, password_hash, display_name) VALUES (?, ?, ?)`,
    ).run(normalizedEmail, passwordHash, displayName);
    const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizedEmail) as
      | { id: number; email: string; display_name: string; created_at: string }
      | undefined;
    if (!row) throw new Error('Account was not created');
    ensureAccountRows(db, row.id, displayName);
    const count = db.prepare('SELECT COUNT(*) AS c FROM users').get() as { c: number };
    if (count.c === 1) claimLegacyData(db, row.id);
    db.exec('COMMIT');
    return { ok: true, user: toAuthUser(row) };
  } catch (e) {
    db.exec('ROLLBACK');
    if (e instanceof Error && /unique/i.test(e.message)) {
      return { ok: false, error: 'An account already exists for that email' };
    }
    return { ok: false, error: 'Could not create the account' };
  }
}

export function findUserByEmail(email: string):
  | (AuthUser & { passwordHash: string })
  | undefined {
  const row = getDb().prepare('SELECT * FROM users WHERE email = ?').get(normalizeEmail(email)) as
    | {
        id: number;
        email: string;
        display_name: string;
        password_hash: string;
        created_at: string;
      }
    | undefined;
  if (!row) return undefined;
  return { ...toAuthUser(row), passwordHash: row.password_hash };
}

export function createSessionRecord(userId: number): { token: string; expiresAt: number } {
  const token = randomBytes(32).toString('hex');
  const now = Math.floor(Date.now() / 1000);
  const expiresAt = now + SESSION_TTL_SECONDS;
  const db = getDb();
  db.prepare('DELETE FROM sessions WHERE expires_at < ?').run(now);
  db.prepare(
    'INSERT INTO sessions (token_hash, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)',
  ).run(hashSessionToken(token), userId, now, expiresAt);
  return { token, expiresAt };
}

export function userForSessionToken(token: string): AuthUser | null {
  if (!/^[a-f0-9]{64}$/i.test(token)) return null;
  const now = Math.floor(Date.now() / 1000);
  const row = getDb()
    .prepare(
      `SELECT u.id, u.email, u.display_name, u.created_at
       FROM sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? AND s.expires_at > ?`,
    )
    .get(hashSessionToken(token), now) as
    | { id: number; email: string; display_name: string; created_at: string }
    | undefined;
  return row ? toAuthUser(row) : null;
}

export function deleteSessionToken(token: string) {
  getDb().prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(token));
}
