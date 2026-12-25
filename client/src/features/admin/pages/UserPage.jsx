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
import { BADGE_ROLES } from '../../../config/publicRoles.js';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { formatDay, timeAgo } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { SECTIONS } from '../nav.js';
import { AdminHead, ConfirmDialog, Loaded, Panel, StatusBadge, Timeline } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { actionName, formatMoment, formatNumber, USER_STATUS } from '../words.js';
import { roleName, useRoleNames } from './UsersPage.jsx';
import { fromServer, t, words } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

/** Chooses a role, then says what it changes before anything is saved. `start` is a choice already made. */
function RoleDialog({ person, start, onClose }) {
  const roles = useRoleNames();
  const { user } = useMe();
  const [wanted, setWanted] = useState(start);
  const [isAsking, setAsking] = useState(Boolean(start));
  const assign = useAdminAction((body) => apiSend('PUT', `/admin/users/${person.id}/role`, body));
  const options = Object.fromEntries(
    Object.entries(roles).filter(([key]) => key !== 'super_admin' || user.role === 'super_admin'),
  );
  if (isAsking) {
    const from = fromServer(person.roleName) ?? roleName(roles, person.role);
    const to = roleName(roles, wanted.role);
    return (
      <ConfirmDialog
        key="confirm"
        title={t('admin.makeNameRole', { name: person.name, role: to })}
        confirm={t('admin.saveRole')}
        action={assign}
        onClose={start ? onClose : () => setAsking(false)}
        onConfirm={() => assign.mutate(wanted, { onSuccess: onClose })}
      >
        <p>{t('admin.roleNowAndAfter', { name: person.name, from, to })}</p>
        {!Object.hasOwn(BADGE_ROLES, wanted.role) && <Notice>{t('admin.thisRoleOpensAdmin')}</Notice>}
      </ConfirmDialog>
    );
  }
  function onSubmit(event) {
    event.preventDefault();
    const { role, note } = Object.fromEntries(new FormData(event.currentTarget));
    if (role === person.role) return onClose();
    setWanted({ role, note: note.trim() || undefined });
    setAsking(true);
  }
  return (
    <Dialog key="choose" title={t('admin.roleOfName', { name: person.name })} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Select
          label={t('admin.role')}
          name="role"
          options={options}
          defaultValue={wanted?.role ?? person.role}
          hint={t('admin.itCountsAtOnceYou')}
        />
        <TextArea
          label={t('admin.whyOptional')}
          name="note"
          rows={3}
          maxLength={300}
          defaultValue={wanted?.note}
        />
        <Button type="submit" size="lg">
          {t('admin.continueToConfirm')}
        </Button>
      </form>
    </Dialog>
  );
}

/** Takes a role back: the person is a member again. */
const RevokeDialog = (props) => <RoleDialog {...props} start={{ role: 'user' }} />;

function EditDialog({ person, onClose }) {
  const save = useAdminAction((body) => apiSend('PATCH', `/admin/users/${person.id}`, body));
  function onSubmit(event) {
    event.preventDefault();
    const { name, locality } = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({ name, locality: locality || null }, { onSuccess: onClose });
  }
  return (
    <Dialog title={t('admin.editName', { name: person.name })} onClose={onClose}>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <Field
          label={t('common.name')}
          name="name"
          maxLength={60}
          defaultValue={person.name}
          error={save.error?.fields?.name}
        />
        <LocalitySelect
          defaultValue={person.locality}
          emptyLabel={t('common.notSet')}
          error={save.error?.fields?.locality}
        />
        <FormError error={save.error} />
        <Button type="submit" size="lg" isBusy={save.isPending}>
          {t('common.save')}
        </Button>
      </form>
    </Dialog>
  );
}

function SuspendDialog({ person, onClose }) {
  const suspend = useAdminAction(
    (body) => apiSend('POST', `/admin/users/${person.id}/suspend`, body),
    t('admin.accountSuspended'),
  );
  return (
    <ConfirmDialog
      title={t('admin.suspendName', { name: person.name })}
      confirm={t('admin.suspend')}
      isDanger
      reason={{ label: t('admin.reason') }}
      action={suspend}
      onClose={onClose}
      onConfirm={({ reason }) => suspend.mutate({ reason }, { onSuccess: onClose })}
    >
      <p>{t('admin.theyAreSignedOutEverywhere')}</p>
    </ConfirmDialog>
  );
}

function DeleteDialog({ person, onClose }) {
  const navigate = useNavigate();
  const remove = useAdminAction(
    (body) => apiSend('DELETE', `/admin/users/${person.id}`, body),
    t('admin.accountDeleted'),
  );
  return (
    <ConfirmDialog
      title={t('admin.deleteNameForGood', { name: person.name })}
      confirm={t('admin.deleteAccount')}
      isDanger
      reason={{ label: t('admin.reason') }}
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
      <p>{t('admin.thisAlsoDeletesEverythingThey')}</p>
    </ConfirmDialog>
  );
}

const DIALOGS = {
  role: RoleDialog,
  revoke: RevokeDialog,
  edit: EditDialog,
  suspend: SuspendDialog,
  delete: DeleteDialog,
};

function Actions({ person }) {
  const [open, setOpen] = useState(null);
  const path = `/admin/users/${person.id}`;
  const verify = useAdminAction((isVerified) => apiSend('PUT', `${path}/verified`, { isVerified }));
  const reactivate = useAdminAction(
    () => apiSend('POST', `${path}/reactivate`),
    t('admin.accountReactivated'),
  );
  const signOut = useAdminAction(
    () => apiSend('POST', `${path}/sign-out`),
    t('admin.signedOutOnEveryDevice'),
  );
  const { may } = person;
  const Open = DIALOGS[open];
  if (!Object.values(may).some(Boolean)) {
    return <p className="text-small text-ink-muted">{t('admin.yourRoleCanLookAt2')}</p>;
  }
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {may.assign && <Button onClick={() => setOpen('role')}>{t('admin.changeRole')}</Button>}
        {may.assign && person.role !== 'user' && (
          <Button variant="quiet" onClick={() => setOpen('revoke')}>
            {t('admin.removeRole')}
          </Button>
        )}
        {may.update && (
          <Button variant="quiet" onClick={() => setOpen('edit')}>
            {t('admin.edit')}
          </Button>
        )}
        {may.verify && (
          <Button
            variant="quiet"
            disabled={verify.isPending}
            onClick={() => verify.mutate(!person.isVerified)}
          >
            {person.isVerified ? t('admin.removeVerification') : t('admin.verify')}
          </Button>
        )}
        {may.suspend && person.devices > 0 && (
          <Button variant="quiet" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
            {t('admin.signOutEverywhere')}
          </Button>
        )}
        {may.suspend &&
          (person.status === 'suspended' ? (
            <Button variant="soft" disabled={reactivate.isPending} onClick={() => reactivate.mutate()}>
              {t('admin.reactivate')}
            </Button>
          ) : (
            <Button variant="quiet" onClick={() => setOpen('suspend')}>
              {t('admin.suspend')}
            </Button>
          ))}
        {may.delete && (
          <Button variant="danger" onClick={() => setOpen('delete')}>
            {t('common.delete')}
          </Button>
        )}
      </div>
      <FormError error={verify.error ?? reactivate.error ?? signOut.error} />
      {Open && <Open person={person} onClose={() => setOpen(null)} />}
    </div>
  );
}

const KIND_OF = { community: 'post', streetfood: 'stall', jobs: 'job', events: 'event', offers: 'promotion' };
const OTHERS = words({ listing: 'common.listings', place: 'admin.places' });

/** How much they published, each number leading to it where this administrator may look. */
function Published({ person }) {
  const { user } = useMe();
  const { counts } = person;
  const lists = SECTIONS.filter(({ need }) => can(user, need));
  return (
    <Panel title={t('admin.whatTheyPublished')}>
      <Facts
        rows={[
          [t('common.posts'), formatNumber(counts.post)],
          [t('common.comments2'), formatNumber(counts.comment)],
          ...Object.entries(OTHERS).map(([kind, label]) => [label, formatNumber(counts[kind])]),
          [t('common.streetFood'), formatNumber(counts.stall)],
          [t('common.jobs'), formatNumber(counts.job)],
          [t('common.events'), formatNumber(counts.event)],
          [t('common.offers'), formatNumber(counts.promotion)],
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
    <Panel title={t('admin.activityHistory')} about={t('admin.whatWasDoneToThis')}>
      <Loaded query={query} title={t('admin.theHistory')} height="h-24">
        {(rows) => (
          <Timeline
            empty={t('admin.nothingYet')}
            items={rows.map(({ id: key, by, action, targetName, note, result, at }) => ({
              id: key,
              title: `${actionName(action)}${targetName ? `: ${targetName}` : ''}${result === 'denied' ? ' ' + t('admin.refused2') : ''}`,
              note,
              when: `${by}, ${formatMoment(at)}`,
            }))}
          />
        )}
      </Loaded>
    </Panel>
  );
}

/** Who gave this person each role, when, and why. */
function RoleHistory({ id }) {
  const roles = useRoleNames();
  const query = useAdmin(`/users/${id}/role-history`);
  const nameOf = (key) => (key ? roleName(roles, key) : '-');
  return (
    <Panel title={t('admin.roleHistory')} about={t('admin.whoGaveRoles')}>
      <Loaded query={query} title={t('admin.theHistory')} height="h-24">
        {(rows) => (
          <Timeline
            empty={t('admin.roleNeverChanged')}
            items={rows.map(({ id: key, by, from, to, note, at }) => ({
              id: key,
              title: t('admin.roleFromTo', { from: nameOf(from), to: nameOf(to) }),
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
          {t(suspension.at ? 'admin.suspendedOnReason' : 'admin.suspendedReason', {
            day: suspension.at && formatDay(suspension.at),
            reason: suspension.reason,
          })}
        </Notice>
      )}
      <Panel>
        <div className="flex flex-wrap items-center gap-3">
          <Photo src={person.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
          <span className="flex flex-wrap gap-2">
            <StatusBadge status={person.status} words={USER_STATUS} />
            <Badge>{fromServer(person.roleName) ?? roleName(roles, person.role)}</Badge>
            {person.isVerified && <Badge tone="blue">{t('common.verified')}</Badge>}
            {person.isOnline && <Badge tone="green">{t('admin.onlineNow')}</Badge>}
          </span>
        </div>
        <Actions person={person} />
      </Panel>
      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={t('admin.account')}>
          <Facts
            rows={[
              [t('common.locality'), localityName(person.locality) ?? t('common.notSet')],
              [t('common.phone'), t('admin.notKeptOnAccounts')],
              [t('admin.emailConfirmed'), person.emailVerified ? t('common.yes') : t('common.no')],
              [t('admin.joined'), formatDay(person.createdAt)],
              [
                t('admin.lastSignIn'),
                person.lastLoginAt ? formatMoment(person.lastLoginAt) : t('admin.notRecorded'),
              ],
              [
                t('admin.lastActive'),
                person.lastActiveAt ? timeAgo(person.lastActiveAt) : t('admin.notRecorded'),
              ],
              [t('admin.signedInDevices'), formatNumber(person.devices)],
              [
                t('admin.activeDays'),
                activeDays.length
                  ? t('admin.countOfTheLatestLast', {
                      count: activeDays.length,
                      activeDays: formatDay(activeDays[0]),
                    })
                  : t('admin.noneCountedYet'),
              ],
            ]}
          />
        </Panel>
        <Published person={person} />
      </div>
      <RoleHistory id={person.id} />
      <History id={person.id} />
    </>
  );
}

export function UserPage() {
  const { id } = useParams();
  const query = useAdmin(`/users/${id}`);
  return (
    <Loaded query={query} title={t('admin.thisAccount')}>
      {(person) => <Person key={person.id} person={person} />}
    </Loaded>
  );
}
