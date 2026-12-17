'use server';

import {
  createAccount,
  findUserByEmail,
  hashPassword,
  normalizeEmail,
  verifyPassword,
} from './auth-store';
import { clearSession, establishSession } from './auth';

export interface AuthActionResult {
  ok: boolean;
  error?: string;
}

function validEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

function validPassword(password: string): boolean {
  return password.length >= 8 && password.length <= 128;
}

export async function signup(input: {
  email: string;
  password: string;
  displayName?: string;
}): Promise<AuthActionResult> {
  const email = normalizeEmail(String(input.email ?? ''));
  const password = String(input.password ?? '');
  const displayName = String(input.displayName ?? '').trim().slice(0, 60);

  if (!validEmail(email)) return { ok: false, error: 'Enter a valid email address' };
  if (!validPassword(password)) {
    return { ok: false, error: 'Password must be at least 8 characters' };
  }

  const created = createAccount(email, hashPassword(password), displayName);
  if (!created.ok) return { ok: false, error: created.error };

  await establishSession(created.user.id);
  return { ok: true };
}

export async function login(input: {
  email: string;
  password: string;
}): Promise<AuthActionResult> {
  const email = normalizeEmail(String(input.email ?? ''));
  const password = String(input.password ?? '');
  if (!validEmail(email) || password.length === 0) {
    return { ok: false, error: 'Invalid email or password' };
  }

  const user = findUserByEmail(email);
  if (!user || !verifyPassword(password, user.passwordHash)) {
    return { ok: false, error: 'Invalid email or password' };
  }

  await establishSession(user.id);
  return { ok: true };
}

export async function logout(): Promise<void> {
  await clearSession();
}
