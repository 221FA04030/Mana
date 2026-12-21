import { useState } from 'react';
import { FormError } from '../../components/Field.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { useMe } from '../auth/useAuth.js';
import { ReasonForm } from './ReasonForm.jsx';
import { useModeration } from './useModeration.js';

/** For admins, on posts and listings: those go live unchecked, so they can be hidden and brought back. */
export function ModerationTools({ kind, item, isHidden }) {
  const { user } = useMe();
  const [isHiding, setHiding] = useState(false);
  const action = useModeration(kind, item.id);
  if (user?.role !== 'admin') return null;
  let tools;
  if (isHidden) {
    tools = (
      <button
        type="button"
        disabled={action.isPending}
        onClick={() => action.mutate({ step: 'restore' })}
        className={`${quietButton} self-start`}
      >
        Bring it back
      </button>
    );
  } else if (isHiding) {
    tools = (
      <ReasonForm
        label="Hide it"
        action={action}
        onSend={(note) => action.mutate({ step: 'hide', note }, { onSuccess: () => setHiding(false) })}
        onCancel={() => setHiding(false)}
      />
    );
  } else {
    tools = (
      <button type="button" onClick={() => setHiding(true)} className={`${quietButton} self-start`}>
        Hide it
      </button>
    );
  }
  return (
    <section aria-label="Moderation" className="flex flex-col gap-2 rounded-2xl bg-surface-soft p-3">
      <p className="text-[13px] font-bold">Admin: {isHidden ? 'Hidden' : 'Live'}</p>
      {tools}
      <FormError error={action.error} />
    </section>
  );
}
