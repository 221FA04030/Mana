import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { toolsClass } from '../../components/surfaces.js';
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
      <Button
        disabled={action.isPending}
        onClick={() => action.mutate({ step: 'restore' })}
        variant="quiet"
        className="self-start"
      >
        Bring it back
      </Button>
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
      <Button onClick={() => setHiding(true)} variant="quiet" className="self-start">
        Hide it
      </Button>
    );
  }
  return (
    <section aria-label="Moderation" className={toolsClass}>
      <p className="text-body font-bold">Admin: {isHidden ? 'Hidden' : 'Live'}</p>
      {tools}
      <FormError error={action.error} />
    </section>
  );
}
