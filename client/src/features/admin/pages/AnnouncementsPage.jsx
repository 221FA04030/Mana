import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Dialog } from '../../../components/Dialog.jsx';
import { Field, FormError, Select, TextArea } from '../../../components/Field.jsx';
import { LocalitySelect } from '../../../components/LocalitySelect.jsx';
import { Skeleton } from '../../../components/Skeleton.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { useMe } from '../../auth/useAuth.js';
import { AdminHead, ConfirmDialog, Loaded, Pager, Panel, StatusBadge } from '../ui/parts.jsx';
import { PersonPicker } from '../ui/PersonPicker.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { DRAFTS, formatMoment, formatNumber } from '../words.js';
import { roleName, useRoleNames } from './UsersPage.jsx';
import { t, words } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

const WHO = words({
  everyone: 'admin.everyone',
  locality: 'admin.peopleInOneLocality',
  role: 'admin.peopleWithOneRole',
  people: 'admin.peopleIChoose',
});

function describe({ kind, role, locality, userIds }, roles) {
  if (kind === 'role') return t('admin.roleRoles', { roles: roleName(roles, role) });
  if (kind === 'locality') return t('admin.localityLocality', { locality: localityName(locality) });
  if (kind === 'people')
    return t(userIds.length === 1 ? 'admin.chosenOne' : 'admin.chosenMany', { count: userIds.length });
  return t('admin.everyone');
}

function DraftDialog({ draft, onClose }) {
  const { user } = useMe();
  const roles = useRoleNames();
  const [kind, setKind] = useState(draft?.audience.kind ?? 'everyone');
  const [people, setPeople] = useState(
    (draft?.audience.userIds ?? []).map((id) => ({ id, name: t('admin.chosenEarlier') })),
  );
  const save = useAdminAction((body) =>
    draft
      ? apiSend('PUT', `/admin/announcements/${draft.id}`, body)
      : apiSend('POST', '/admin/announcements', body),
  );
  const errors = save.error?.fields ?? {};
  const mayPick = can(user, 'users.view');
  const who = Object.fromEntries(Object.entries(WHO).filter(([key]) => key !== 'people' || mayPick));
  function onSubmit(event) {
    event.preventDefault();
    const { title, body, role, locality } = Object.fromEntries(new FormData(event.currentTarget));
    const extra = { role: { role }, locality: { locality }, people: { userIds: people.map(({ id }) => id) } }[
      kind
    ];
    save.mutate({ title, body, audience: { kind, ...extra } }, { onSuccess: onClose });
  }
  return (
    <Dialog title={draft ? t('admin.editTheDraft') : t('admin.newAnnouncement')} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field
          label={t('common.title')}
          name="title"
          maxLength={80}
          defaultValue={draft?.title}
          error={errors.title}
        />
        <TextArea
          label={t('common.message')}
          name="body"
          rows={4}
          maxLength={300}
          defaultValue={draft?.body}
          error={errors.body}
        />
        <Select
          label={t('admin.whoGetsIt')}
          options={who}
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        />
        {kind === 'role' && (
          <Select
            label={t('admin.role')}
            name="role"
            options={roles}
            defaultValue={draft?.audience.role ?? 'user'}
            error={errors['audience.role']}
          />
        )}
        {kind === 'locality' && (
          <LocalitySelect
            defaultValue={draft?.audience.locality}
            emptyLabel={t('common.chooseALocality')}
            error={errors['audience.locality']}
          />
        )}
        {kind === 'people' && (
          <>
            {people.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {people.map(({ id, name }) => (
                  <li key={id}>
                    <Button
                      size="sm"
                      variant="soft"
                      aria-label={t('admin.removeName', { name })}
                      onClick={() => setPeople(people.filter((one) => one.id !== id))}
                    >
                      {name} ×
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <PersonPicker
              label={t('admin.addAPerson')}
              hint={errors['audience.userIds']}
              onPick={(one) => setPeople([...people.filter(({ id }) => id !== one.id), one])}
            />
          </>
        )}
        <FormError error={save.error} />
        <p className="text-small text-ink-muted">{t('admin.savingSendsNothingYetYou')}</p>
        <Button type="submit" size="lg" isBusy={save.isPending}>
          {t('admin.saveDraft')}
        </Button>
      </form>
    </Dialog>
  );
}

/** Says how many people it reaches before anything is sent. */
function SendDialog({ item, onClose }) {
  const audience = Object.fromEntries(
    Object.entries(item.audience).filter(
      ([key, value]) => key === 'kind' || (Array.isArray(value) ? value.length : value),
    ),
  );
  const counted = useQuery({
    queryKey: ['admin', 'reach', item.id],
    queryFn: () => apiSend('POST', '/admin/announcements/reach', { audience }),
    staleTime: 'static', // counted once each time it is asked; sending does not count again
    gcTime: 0,
  });
  const send = useAdminAction(
    () => apiSend('POST', `/admin/announcements/${item.id}/send`),
    t('admin.announcementSentSuccessfully'),
  );
  const count = counted.data?.data.count;
  return (
    <ConfirmDialog
      title={t('admin.sendTitle', { title: item.title })}
      confirm={t('admin.sendNow')}
      action={send}
      onClose={onClose}
      onConfirm={() => send.mutate(undefined, { onSuccess: onClose })}
    >
      {count === undefined ? (
        <Skeleton className="h-5" />
      ) : (
        <p className="font-bold text-ink">
          {t(count === 1 ? 'admin.goesToOne' : 'admin.goesToMany', { count: formatNumber(count) })}
        </p>
      )}
      <p>{t('admin.itShowsInTheirNotifications')}</p>
    </ConfirmDialog>
  );
}

function SimpleDialog({ item, onClose, title, confirm, text, method, path = '' }) {
  const action = useAdminAction(() => apiSend(method, `/admin/announcements/${item.id}${path}`));
  return (
    <ConfirmDialog
      title={title}
      confirm={confirm}
      isDanger
      action={action}
      onClose={onClose}
      onConfirm={() => action.mutate(undefined, { onSuccess: onClose })}
    >
      <p>{text}</p>
    </ConfirmDialog>
  );
}
const WithdrawDialog = (props) => (
  <SimpleDialog
    {...props}
    title={t('admin.withdrawThisAnnouncement')}
    confirm={t('admin.withdraw')}
    text={t('admin.itDisappearsFromEveryonesNotifications')}
    method="POST"
    path="/withdraw"
  />
);
const DeleteDialog = (props) => (
  <SimpleDialog
    {...props}
    title={t('admin.deleteThisDraft')}
    confirm={t('common.delete')}
    text={t('admin.itWasNeverSent')}
    method="DELETE"
  />
);

const DIALOGS = { send: SendDialog, withdraw: WithdrawDialog, delete: DeleteDialog };

export function AnnouncementsPage() {
  const { user } = useMe();
  const roles = useRoleNames();
  const [values, set] = useListQuery([]);
  const query = useAdmin('/announcements', values);
  const [open, setOpen] = useState(null);
  const maySend = can(user, 'announcements.send');
  const Open = DIALOGS[open?.what];
  const close = () => setOpen(null);
  return (
    <>
      <AdminHead title={t('admin.announcements')} about={t('admin.shortMessagesToMembersIn')}>
        {maySend && <Button onClick={() => setOpen({ what: 'draft' })}>{t('admin.newAnnouncement')}</Button>}
      </AdminHead>
      <Loaded query={query} title={t('admin.theAnnouncements')}>
        {(data, { meta }) => (
          <>
            <p className="text-small text-ink-muted">
              {t('admin.atMostMostperdayCanBe', { mostPerDay: meta.mostPerDay })}
            </p>
            {data.length ? (
              <ul className="grid gap-3 xl:grid-cols-2">
                {data.map((item) => (
                  <li key={item.id} className="min-w-0">
                    <Panel
                      title={item.title}
                      action={<StatusBadge status={item.status} words={DRAFTS} />}
                      className="h-full"
                    >
                      <p className="text-body break-words whitespace-pre-line">{item.body}</p>
                      <p className="text-small text-ink-muted">
                        {t('admin.audienceByCreatedbySentat', {
                          audience: describe(item.audience, roles),
                          createdBy: item.createdBy,
                          sentAt: formatMoment(item.sentAt ?? item.createdAt),
                        })}
                      </p>
                      {item.status === 'sent' && (
                        <p className="text-body font-semibold">
                          {t('admin.deliveredAndRead', {
                            recipients: formatNumber(item.recipients),
                            read: formatNumber(item.read),
                            share:
                              item.recipients > 0 && ` (${Math.round((item.read / item.recipients) * 100)}%)`,
                          })}
                        </p>
                      )}
                      {maySend && (
                        <span className="mt-auto flex flex-wrap gap-2">
                          {item.status === 'draft' && (
                            <>
                              <Button onClick={() => setOpen({ what: 'send', item })}>
                                {t('common.send')}
                              </Button>
                              <Button variant="quiet" onClick={() => setOpen({ what: 'draft', item })}>
                                {t('admin.edit')}
                              </Button>
                              <Button variant="quiet" onClick={() => setOpen({ what: 'delete', item })}>
                                {t('common.delete')}
                              </Button>
                            </>
                          )}
                          {item.status === 'sent' && (
                            <Button variant="quiet" onClick={() => setOpen({ what: 'withdraw', item })}>
                              {t('admin.withdraw')}
                            </Button>
                          )}
                        </span>
                      )}
                    </Panel>
                  </li>
                ))}
              </ul>
            ) : (
              <StateCard icon="campaign" title={t('admin.noAnnouncementsYet')} />
            )}
            <Pager meta={{ ...meta, total: undefined }} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
      {open?.what === 'draft' && <DraftDialog draft={open.item} onClose={close} />}
      {Open && <Open item={open.item} onClose={close} />}
    </>
  );
}
