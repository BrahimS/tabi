'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { logout } from '@/lib/auth-actions';

export function LogoutButton() {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function signOut() {
    startTransition(async () => {
      await logout();
      router.replace('/login');
      router.refresh();
    });
  }

  return (
    <button onClick={signOut} disabled={pending} className="btn-ghost px-5 py-2.5">
      {pending ? 'Signing out…' : 'Sign out'}
    </button>
  );
}
