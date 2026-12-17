import { redirect } from 'next/navigation';
import { SignupForm } from '@/components/AuthForms';
import { getCurrentUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function SignupPage() {
  if (await getCurrentUser()) redirect('/');
  return (
    <div className="py-8">
      <SignupForm />
    </div>
  );
}
