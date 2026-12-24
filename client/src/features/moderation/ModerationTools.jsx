import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { canContent, moduleOf } from '../../lib/access.js';
import { useMe } from '../auth/useAuth.js';
import { ReasonForm } from './ReasonForm.jsx';
import { useModeration } from './useModeration.js';
import { t, words } from '../../i18n/t.js';

const WAITS = words({
  pending: 'common.waitingForApproval',
  rejected: 'common.needsChanges',
  closed: 'moderation.closed',
});

/** For staff, on posts and listings: those go live unchecked, so they can be hidden and brought back. */
export function ModerationTools({ kind, item, isHidden }) {
  const { user } = useMe();
  const [isHiding, setHiding] = useState(false);
  const action = useModeration(kind, item.id);
  if (!canContent(user, moduleOf(kind, item.type), 'approve')) return null;
  let tools;
  if (isHidden) {
    tools = (
      <Button
        disabled={action.isPending}
        onClick={() => action.mutate({ step: 'restore' })}
        variant="quiet"
        className="self-start"
      >
        {t('common.bringItBack')}
      </Button>
    );
  } else if (isHiding) {
    tools = (
      <ReasonForm
        label={t('common.hideIt')}
        action={action}
        onSend={(note) => action.mutate({ step: 'hide', note }, { onSuccess: () => setHiding(false) })}
        onCancel={() => setHiding(false)}
      />
    );
  } else {
    tools = (
      <Button onClick={() => setHiding(true)} variant="quiet" className="self-start">
        {t('common.hideIt')}
      </Button>
    );
  }
  return (
    <section aria-label={t('common.moderation')} className={toolsClass}>
      <p className="text-body font-bold">
        {t('moderation.adminIshidden', {
          isHidden: isHidden ? t('common.hidden') : (WAITS[item.status] ?? t('common.live')),
        })}
      </p>
      {tools}
      <Button to={`/admin/${moduleOf(kind, item.type)}/${item.id}`} variant="quiet" className="self-start">
        {t('moderation.openInTheDashboard')}
      </Button>
      <FormError error={action.error} />
    </section>
  );
}
