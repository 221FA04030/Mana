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

const WHO = {
  everyone: 'Everyone',
  locality: 'People in one locality',
  role: 'People with one role',
  people: 'People I choose',
};

function describe({ kind, role, locality, userIds }, roles) {
  if (kind === 'role') return `Role: ${roleName(roles, role)}`;
  if (kind === 'locality') return `Locality: ${locality}`;
  if (kind === 'people') return `${userIds.length} chosen ${userIds.length === 1 ? 'person' : 'people'}`;
  return 'Everyone';
}

function DraftDialog({ draft, onClose }) {
  const { user } = useMe();
  const roles = useRoleNames();
  const [kind, setKind] = useState(draft?.audience.kind ?? 'everyone');
  const [people, setPeople] = useState(
    (draft?.audience.userIds ?? []).map((id) => ({ id, name: 'Chosen earlier' })),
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
    <Dialog title={draft ? 'Edit the draft' : 'New announcement'} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field label="Title" name="title" maxLength={80} defaultValue={draft?.title} error={errors.title} />
        <TextArea
          label="Message"
          name="body"
          rows={4}
          maxLength={300}
          defaultValue={draft?.body}
          error={errors.body}
        />
        <Select
          label="Who gets it"
          options={who}
          value={kind}
          onChange={(event) => setKind(event.target.value)}
        />
        {kind === 'role' && (
          <Select
            label="Role"
            name="role"
            options={roles}
            defaultValue={draft?.audience.role ?? 'user'}
            error={errors['audience.role']}
          />
        )}
        {kind === 'locality' && (
          <LocalitySelect
            defaultValue={draft?.audience.locality}
            emptyLabel="Choose a locality"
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
                      aria-label={`Remove ${name}`}
                      onClick={() => setPeople(people.filter((one) => one.id !== id))}
                    >
                      {name} ×
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <PersonPicker
              label="Add a person"
              hint={errors['audience.userIds']}
              onPick={(one) => setPeople([...people.filter(({ id }) => id !== one.id), one])}
            />
          </>
        )}
        <FormError error={save.error} />
        <p className="text-small text-ink-muted">
          Saving sends nothing yet. You see how many people it reaches first.
        </p>
        <Button type="submit" size="lg" isBusy={save.isPending}>
          Save draft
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
    'Announcement sent successfully!',
  );
  const count = counted.data?.data.count;
  return (
    <ConfirmDialog
      title={`Send “${item.title}”?`}
      confirm="Send now"
      action={send}
      onClose={onClose}
      onConfirm={() => send.mutate(undefined, { onSuccess: onClose })}
    >
      {count === undefined ? (
        <Skeleton className="h-5" />
      ) : (
        <p className="font-bold text-ink">
          It goes to {formatNumber(count)} {count === 1 ? 'person' : 'people'}.
        </p>
      )}
      <p>It shows in their notifications. You can withdraw it afterwards, but some may have read it.</p>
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
    title="Withdraw this announcement?"
    confirm="Withdraw"
    text="It disappears from everyone's notifications and cannot be sent again."
    method="POST"
    path="/withdraw"
  />
);
const DeleteDialog = (props) => (
  <SimpleDialog
    {...props}
    title="Delete this draft?"
    confirm="Delete"
    text="It was never sent."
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
      <AdminHead title="Announcements" about="Short messages to members, in their notifications">
        {maySend && <Button onClick={() => setOpen({ what: 'draft' })}>New announcement</Button>}
      </AdminHead>
      <Loaded query={query} title="The announcements">
        {(data, { meta }) => (
          <>
            <p className="text-small text-ink-muted">
              At most {meta.mostPerDay} can be sent in 24 hours, by all administrators together.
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
                        {describe(item.audience, roles)} · by {item.createdBy},{' '}
                        {formatMoment(item.sentAt ?? item.createdAt)}
                      </p>
                      {item.status === 'sent' && (
                        <p className="text-body font-semibold">
                          Delivered to {formatNumber(item.recipients)}, read by {formatNumber(item.read)}
                          {item.recipients > 0 && ` (${Math.round((item.read / item.recipients) * 100)}%)`}
                        </p>
                      )}
                      {maySend && (
                        <span className="mt-auto flex flex-wrap gap-2">
                          {item.status === 'draft' && (
                            <>
                              <Button onClick={() => setOpen({ what: 'send', item })}>Send</Button>
                              <Button variant="quiet" onClick={() => setOpen({ what: 'draft', item })}>
                                Edit
                              </Button>
                              <Button variant="quiet" onClick={() => setOpen({ what: 'delete', item })}>
                                Delete
                              </Button>
                            </>
                          )}
                          {item.status === 'sent' && (
                            <Button variant="quiet" onClick={() => setOpen({ what: 'withdraw', item })}>
                              Withdraw
                            </Button>
                          )}
                        </span>
                      )}
                    </Panel>
                  </li>
                ))}
              </ul>
            ) : (
              <StateCard icon="campaign" title="No announcements yet" />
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
