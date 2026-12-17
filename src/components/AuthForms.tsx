'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { login, signup } from '@/lib/auth-actions';

const inputClass =
  'w-full rounded-xl border border-line bg-white px-4 py-2.5 outline-none transition focus:border-vermilion';

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      const res = await login({ email, password });
      if (res.ok) {
        router.replace('/');
        router.refresh();
      } else {
        setError(res.error ?? 'Could not sign in');
      }
    });
  }

  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-md p-6 sm:p-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Welcome back</h1>
      <p className="mt-1 text-sm text-ink-soft">Sign in to continue your Japanese journey.</p>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="login-email" className="mb-1 block text-sm font-bold">
            Email
          </label>
          <input
            id="login-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="login-password" className="mb-1 block text-sm font-bold">
            Password
          </label>
          <input
            id="login-password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
        </div>
      </div>

      {error && <p className="mt-4 text-sm font-bold text-vermilion">{error}</p>}

      <button type="submit" disabled={pending} className="btn-primary mt-6 w-full py-3">
        {pending ? 'Signing in…' : 'Sign in'}
      </button>
      <p className="mt-4 text-center text-sm text-ink-soft">
        New to Tabi?{' '}
        <Link href="/signup" className="font-bold text-vermilion hover:underline">
          Create an account
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      const res = await signup({ email, password, displayName });
      if (res.ok) {
        router.replace('/');
        router.refresh();
      } else {
        setError(res.error ?? 'Could not create the account');
      }
    });
  }

  return (
    <form onSubmit={submit} className="card mx-auto w-full max-w-md p-6 sm:p-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Create your account</h1>
      <p className="mt-1 text-sm text-ink-soft">
        Your lessons, review deck, scores, and writing practice stay tied to this account.
      </p>

      <div className="mt-6 space-y-4">
        <div>
          <label htmlFor="signup-name" className="mb-1 block text-sm font-bold">
            Display name <span className="font-normal text-ink-soft">(optional)</span>
          </label>
          <input
            id="signup-name"
            autoComplete="name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            className={inputClass}
            placeholder="What should we call you?"
          />
        </div>
        <div>
          <label htmlFor="signup-email" className="mb-1 block text-sm font-bold">
            Email
          </label>
          <input
            id="signup-email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="signup-password" className="mb-1 block text-sm font-bold">
            Password
          </label>
          <input
            id="signup-password"
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className={inputClass}
          />
          <p className="mt-1 text-xs text-ink-soft">At least 8 characters.</p>
        </div>
      </div>

      {error && <p className="mt-4 text-sm font-bold text-vermilion">{error}</p>}

      <button type="submit" disabled={pending} className="btn-primary mt-6 w-full py-3">
        {pending ? 'Creating account…' : 'Create account'}
      </button>
      <p className="mt-4 text-center text-sm text-ink-soft">
        Already have an account?{' '}
        <Link href="/login" className="font-bold text-vermilion hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  );
}
