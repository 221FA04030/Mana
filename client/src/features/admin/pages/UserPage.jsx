import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button, TextLink } from '../../../components/Button.jsx';
import { Dialog } from '../../../components/Dialog.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { Field, FormError, Select, TextArea } from '../../../components/Field.jsx';
import { LocalitySelect } from '../../../components/LocalitySelect.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { formatDay, timeAgo } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { SECTIONS } from '../nav.js';
import { AdminHead, ConfirmDialog, Loaded, Panel, StatusBadge, Timeline } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { actionName, formatMoment, formatNumber, USER_STATUS } from '../words.js';
import { roleName, useRoleNames } from './UsersPage.jsx';

function RoleDialog({ person, onClose }) {
  const roles = useRoleNames();
  const { user } = useMe();
  const assign = useAdminAction((body) => apiSend('PUT', `/admin/users/${person.id}/role`, body));
  const options = Object.fromEntries(
    Object.entries(roles).filter(([key]) => key !== 'super_admin' || user.role === 'super_admin'),
  );
  function onSubmit(event) {
    event.preventDefault();
    const { role, note } = Object.fromEntries(new FormData(event.currentTarget));
    assign.mutate({ role, note: note.trim() || undefined }, { onSuccess: onClose });
  }
  return (
    <Dialog title={`Role of ${person.name}`} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Select
          label="Role"
          name="role"
          options={options}
          defaultValue={person.role}
          error={assign.error?.fields?.role}
          hint="It counts at once. You can only give what you may do yourself."
        />
        <TextArea label="Why (optional)" name="note" rows={3} maxLength={300} />
        <FormError error={assign.error} />
        <Button type="submit" size="lg" isBusy={assign.isPending}>
          Save role
        </Button>
      </form>
    </Dialog>
  );
}

function EditDialog({ person, onClose }) {
  const save = useAdminAction((body) => apiSend('PATCH', `/admin/users/${person.id}`, body));
  function onSubmit(event) {
    event.preventDefault();
    const { name, locality } = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({ name, locality: locality || null }, { onSuccess: onClose });
  }
  return (
    <Dialog title={`Edit ${person.name}`} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field
          label="Name"
          name="name"
          maxLength={60}
          defaultValue={person.name}
          error={save.error?.fields?.name}
        />
        <LocalitySelect
          defaultValue={person.locality}
          emptyLabel="Not set"
          error={save.error?.fields?.locality}
        />
        <FormError error={save.error} />
        <Button type="submit" size="lg" isBusy={save.isPending}>
          Save
        </Button>
      </form>
    </Dialog>
  );
}

function SuspendDialog({ person, onClose }) {
  const suspend = useAdminAction(
    (body) => apiSend('POST', `/admin/users/${person.id}/suspend`, body),
    'Account suspended.',
  );
  return (
    <ConfirmDialog
      title={`Suspend ${person.name}?`}
      confirm="Suspend"
      isDanger
      reason={{ label: 'Reason' }}
      action={suspend}
      onClose={onClose}
      onConfirm={({ reason }) => suspend.mutate({ reason }, { onSuccess: onClose })}
    >
      <p>They are signed out everywhere and cannot sign in until you reactivate the account.</p>
    </ConfirmDialog>
  );
}

function DeleteDialog({ person, onClose }) {
  const navigate = useNavigate();
  const remove = useAdminAction(
    (body) => apiSend('DELETE', `/admin/users/${person.id}`, body),
    'Account deleted.',
  );
  return (
    <ConfirmDialog
      title={`Delete ${person.name} for good?`}
      confirm="Delete account"
      isDanger
      reason={{ label: 'Reason' }}
      typed={person.email}
      action={remove}
      onClose={onClose}
      onConfirm={({ reason, typed }) =>
        remove.mutate(
          { email: typed, note: reason },
          { onSuccess: () => navigate('/admin/users', { replace: true }) },
        )
      }
    >
      <p>
        This also deletes everything they published: posts, comments, listings, places, events and offers. It
        cannot be undone. Suspending keeps it all.
      </p>
    </ConfirmDialog>
  );
}

const DIALOGS = { role: RoleDialog, edit: EditDialog, suspend: SuspendDialog, delete: DeleteDialog };

function Actions({ person }) {
  const [open, setOpen] = useState(null);
  const path = `/admin/users/${person.id}`;
  const verify = useAdminAction((isVerified) => apiSend('PUT', `${path}/verified`, { isVerified }));
  const reactivate = useAdminAction(() => apiSend('POST', `${path}/reactivate`), 'Account reactivated.');
  const signOut = useAdminAction(() => apiSend('POST', `${path}/sign-out`), 'Signed out on every device.');
  const { may } = person;
  const Open = DIALOGS[open];
  if (!Object.values(may).some(Boolean)) {
    return <p className="text-small text-ink-muted">Your role can look at this account but not change it.</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {may.assign && <Button onClick={() => setOpen('role')}>Change role</Button>}
        {may.update && (
          <Button variant="quiet" onClick={() => setOpen('edit')}>
            Edit
          </Button>
        )}
        {may.verify && (
          <Button
            variant="quiet"
            disabled={verify.isPending}
            onClick={() => verify.mutate(!person.isVerified)}
          >
            {person.isVerified ? 'Remove verification' : 'Verify'}
          </Button>
        )}
        {may.suspend && person.devices > 0 && (
          <Button variant="quiet" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            Sign out everywhere
          </Button>
        )}
        {may.suspend &&
          (person.status === 'suspended' ? (
            <Button variant="soft" disabled={reactivate.isPending} onClick={() => reactivate.mutate()}>
              Reactivate
            </Button>
          ) : (
            <Button variant="quiet" onClick={() => setOpen('suspend')}>
              Suspend
            </Button>
          ))}
        {may.delete && (
          <Button variant="danger" onClick={() => setOpen('delete')}>
            Delete
          </Button>
        )}
      </div>
      <FormError error={verify.error ?? reactivate.error ?? signOut.error} />
      {Open && <Open person={person} onClose={() => setOpen(null)} />}
    </div>
  );
}

const KIND_OF = { community: 'post', events: 'event', offers: 'promotion' };
const OTHERS = {
  listing: 'Listings',
  place: 'Places',
};

/** How much they published, each number leading to it where this administrator may look. */
function Published({ person }) {
  const { user } = useMe();
  const { counts } = person;
  const lists = SECTIONS.filter(({ need }) => can(user, need));
  return (
    <Panel title="What they published">
      <Facts
        rows={[
          ['Posts', formatNumber(counts.post)],
          ['Comments', formatNumber(counts.comment)],
          ...Object.entries(OTHERS).map(([kind, label]) => [label, formatNumber(counts[kind])]),
          ['Events', formatNumber(counts.event)],
          ['Offers', formatNumber(counts.promotion)],
        ]}
      />
      {lists.length > 0 && (
        <p className="flex flex-wrap gap-x-4 gap-y-1 text-body">
          {lists
            .filter(({ key }) => !KIND_OF[key] || counts[KIND_OF[key]] > 0)
            .filter(({ key }) => KIND_OF[key] || counts.listing + counts.place > 0)
            .map(({ key, to, label }) => (
              <TextLink key={key} to={`${to}?owner=${person.id}`}>
                {label}
              </TextLink>
            ))}
        </p>
      )}
    </Panel>
  );
}

function History({ id }) {
  const query = useAdmin(`/users/${id}/history`);
  return (
    <Panel title="Activity history" about="What was done to this account, and what they did as staff">
      <Loaded query={query} title="The history" height="h-24">
        {(rows) => (
          <Timeline
            empty="Nothing yet."
            items={rows.map(({ id: key, by, action, targetName, note, result, at }) => ({
              id: key,
              title: `${actionName(action)}${targetName ? `: ${targetName}` : ''}${result === 'denied' ? ' (refused)' : ''}`,
              note,
              when: `${by}, ${formatMoment(at)}`,
            }))}
          />
        )}
      </Loaded>
    </Panel>
  );
}

function Person({ person }) {
  const roles = useRoleNames();
  const { suspension, activeDays } = person;
  return (
    <>
      <AdminHead title={person.name} about={person.email} />
      {suspension && (
        <Notice tone="error">
          Suspended{suspension.at ? ` on ${formatDay(suspension.at)}` : ''}: {suspension.reason}
        </Notice>
      )}
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Photo src={person.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
          <span className="flex flex-wrap gap-2">
            <StatusBadge status={person.status} words={USER_STATUS} />
            <Badge>{person.roleName ?? roleName(roles, person.role)}</Badge>
            {person.isVerified && <Badge tone="blue">Verified</Badge>}
            {person.isOnline && <Badge tone="green">Online now</Badge>}
          </span>
        </div>
        <Actions person={person} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Account">
          <Facts
            rows={[
              ['Locality', person.locality ?? 'Not set'],
              ['Phone', 'Not kept on accounts'],
              ['Email confirmed', person.emailVerified ? 'Yes' : 'No'],
              ['Joined', formatDay(person.createdAt)],
              ['Last sign-in', person.lastLoginAt ? formatMoment(person.lastLoginAt) : 'Not recorded'],
              ['Last active', person.lastActiveAt ? timeAgo(person.lastActiveAt) : 'Not recorded'],
              ['Signed-in devices', formatNumber(person.devices)],
              [
                'Active days',
                activeDays.length
                  ? `${activeDays.length} of the latest, last ${formatDay(activeDays[0])}`
                  : 'None counted yet',
              ],
            ]}
          />
        </Panel>
        <Published person={person} />
      </div>
      <History id={person.id} />
    </>
  );
}

export function UserPage() {
  const { id } = useParams();
  const query = useAdmin(`/users/${id}`);
  return (
    <Loaded query={query} title="This account">
      {(person) => <Person key={person.id} person={person} />}
    </Loaded>
  );
}
