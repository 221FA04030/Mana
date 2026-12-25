import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Author } from '../../components/Author.jsx';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Loaded, Panel } from '../../components/Panel.jsx';
import { apiGet, apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

/** Every list that leaves out what blocked people made. */
const CHANGES = [
  ['blocked'],
  ['person'],
  ['posts'],
  ['post'],
  ['comments'],
  ['listings'],
  ['home'],
  ['search'],
];

const useUnblock = () =>
  useAction((id) => apiSend('DELETE', `/users/${id}/block`), {
    refresh: CHANGES,
    done: t('people.unblocked'),
  });

/** On someone's page: stops them from reaching this person, and hides what they publish. */
export function BlockButton({ person }) {
  const [isAsking, setAsking] = useState(false);
  const block = useAction(() => apiSend('PUT', `/users/${person.id}/block`), {
    refresh: CHANGES,
    done: t('people.blocked'),
  });
  const unblock = useUnblock();
  if (person.isBlocked)
    return (
      <>
        <Button variant="quiet" isBusy={unblock.isPending} onClick={() => unblock.mutate(person.id)}>
          {t('people.unblock')}
        </Button>
        <FormError error={unblock.error} />
      </>
    );
  return (
    <>
      <Button variant="quiet" aria-haspopup="dialog" onClick={() => setAsking(true)}>
        <Icon name="block" size={16} />
        {t('people.block')}
      </Button>
      {isAsking && (
        <Dialog title={t('people.blockName', { name: person.name })} onClose={() => setAsking(false)}>
          <p className="text-body text-ink-muted">{t('people.whatBlockingDoes')}</p>
          <FormError error={block.error} />
          <div className="flex flex-wrap justify-end gap-2">
            <Button variant="quiet" onClick={() => setAsking(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              variant="danger"
              isBusy={block.isPending}
              onClick={() => block.mutate(undefined, { onSuccess: () => setAsking(false) })}
            >
              {t('people.yesBlock')}
            </Button>
          </div>
        </Dialog>
      )}
    </>
  );
}

/** Under Account & Security: whom this person blocked, and the way back. */
export function BlockedPeople() {
  const query = useQuery({
    queryKey: ['blocked'],
    queryFn: ({ signal }) => apiGet('/users/blocked', { signal }),
  });
  const unblock = useUnblock();
  return (
    <Panel title={t('people.blockedPeople')} about={t('people.whatBlockingDoes')}>
      <Loaded query={query} title={t('people.blockedPeople')} height="h-16">
        {(people) =>
          people.length ? (
            <ul className="flex flex-col divide-y divide-border">
              {people.map((person) => (
                <li key={person.id} className="flex items-center justify-between gap-3 py-2.5">
                  <Author person={person} />
                  <Button
                    size="sm"
                    variant="quiet"
                    disabled={unblock.isPending}
                    onClick={() => unblock.mutate(person.id)}
                  >
                    {t('people.unblock')}
                  </Button>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>{t('people.nobodyBlocked')}</EmptyNote>
          )
        }
      </Loaded>
      <FormError error={unblock.error} />
    </Panel>
  );
}
