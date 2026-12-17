import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import {
  createSessionRecord,
  deleteSessionToken,
  userForSessionToken,
  type AuthUser,
} from './auth-store';

export const SESSION_COOKIE = 'tabi_session';

export async function getCurrentUser(): Promise<AuthUser | null> {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) return null;
  return userForSessionToken(token);
}

export async function requireUser(): Promise<AuthUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  return user;
}

export async function establishSession(userId: number) {
  const session = createSessionRecord(userId);
  (await cookies()).set(SESSION_COOKIE, session.token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: new Date(session.expiresAt * 1000),
  });
}

export async function clearSession() {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (token) deleteSessionToken(token);
  store.delete(SESSION_COOKIE);
}
