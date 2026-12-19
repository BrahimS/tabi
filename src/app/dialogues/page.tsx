import { AvatarConversation } from '@/components/AvatarConversation';
import { DialogueHub } from '@/components/DialogueHub';
import { getDialogueStates } from '@/lib/data';
import { requireUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function DialoguesPage() {
  const user = await requireUser();
  const states = Object.fromEntries(getDialogueStates(user.id));
  return (
    <div>
      <header className="mx-auto max-w-2xl">
        <h1 className="text-3xl font-extrabold tracking-tight">Practice with your Japanese tutor</h1>
        <p className="mt-1 text-sm text-ink-soft">
          Speak freely with Aoi, get instant corrections, then rehearse scripted scenes for the moments you&apos;ll actually face.
        </p>
      </header>
      <div className="mt-8">
        <AvatarConversation />
      </div>
      <div className="mt-10">
        <h2 className="text-xl font-extrabold">Scripted scenario dialogues</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Pick your replies and learn from the corrections.
        </p>
        <div className="mt-4">
          <DialogueHub states={states} />
        </div>
      </div>
    </div>
  );
}
