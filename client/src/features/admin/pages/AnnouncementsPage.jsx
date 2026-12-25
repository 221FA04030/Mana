import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Dialog } from '../../../components/Dialog.jsx';
import { Field, FormError, Select, TextArea } from '../../../components/Field.jsx';
import { LocalitySelect } from '../../../components/LocalitySelect.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { PhotoPicker } from '../../../components/PhotoPicker.jsx';
import { Skeleton } from '../../../components/Skeleton.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { useAuthOptions, useMe } from '../../auth/useAuth.js';
import { AnnouncementView } from '../../notifications/AnnouncementView.jsx';
import { ANNOUNCEMENT_TYPES, PRIORITIES, PRIORITY_TONES } from '../../notifications/words.js';
import { AdminHead, ConfirmDialog, Loaded, MetricCard, Pager, Panel, StatusBadge } from '../ui/parts.jsx';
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
  const hasUploads = useAuthOptions()?.uploads;
  const [photos, setPhotos] = useState(draft?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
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
    const { role, locality, ...fields } = Object.fromEntries(new FormData(event.currentTarget));
    const extra = { role: { role }, locality: { locality }, people: { userIds: people.map(({ id }) => id) } }[
      kind
    ];
    const photoIds = photos.map(({ id }) => id);
    save.mutate({ ...fields, photoIds, audience: { kind, ...extra } }, { onSuccess: onClose });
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
          rows={6}
          maxLength={2000}
          defaultValue={draft?.body}
          error={errors.body}
        />
        <div className="grid grid-cols-2 gap-3">
          <Select
            label={t('admin.announcementType')}
            name="type"
            options={ANNOUNCEMENT_TYPES}
            defaultValue={draft?.type ?? 'general'}
            error={errors.type}
          />
          <Select
            label={t('admin.priority')}
            name="priority"
            options={PRIORITIES}
            defaultValue={draft?.priority ?? 'normal'}
            error={errors.priority}
          />
        </div>
        {hasUploads && (
          <PhotoPicker
            purpose="announcement"
            max={1}
            photos={photos}
            onChange={setPhotos}
            onBusy={setUploading}
            hint={t('admin.oneImageOptional')}
          />
        )}
        <Field
          label={t('admin.buttonText')}
          name="actionText"
          maxLength={30}
          defaultValue={draft?.actionText ?? ''}
          error={errors.actionText}
        />
        <Field
          label={t('admin.buttonLink')}
          name="actionUrl"
          maxLength={500}
          hint={t('admin.buttonLinkHint')}
          defaultValue={draft?.actionUrl ?? ''}
          error={errors.actionUrl}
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
        <Button type="submit" size="lg" isBusy={save.isPending} disabled={isUploading}>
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
  const isForAll = item.audience.kind === 'everyone';
  return (
    <ConfirmDialog
      title={isForAll ? t('admin.sendToAllUsers') : t('admin.sendTitle', { title: item.title })}
      confirm={t('admin.sendNow')}
      action={send}
      onClose={onClose}
      onConfirm={() => send.mutate(undefined, { onSuccess: onClose })}
    >
      {isForAll && <p className="text-ink">{t('admin.sureToSendToAll')}</p>}
      {count === undefined ? (
        <Skeleton className="h-5" />
      ) : (
        <p className="font-bold text-ink">
          {t(count === 1 ? 'admin.goesToOne' : 'admin.goesToMany', { count: formatNumber(count) })}
        </p>
      )}
      <p>{t('admin.itShowsInTheirNotifications')}</p>
      {item.audience.kind !== 'people' && <p>{t('admin.notToYourself')}</p>}
      <AnnouncementView item={item} />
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

const ArchiveDialog = ({ item, onClose }) => {
  const isArchived = !item.isArchived;
  const archive = useAdminAction(() =>
    apiSend('POST', `/admin/announcements/${item.id}/archive`, { isArchived }),
  );
  return (
    <ConfirmDialog
      title={isArchived ? t('admin.archiveThisAnnouncement') : t('admin.bringBackThisAnnouncement')}
      confirm={isArchived ? t('admin.archive') : t('admin.bringBack')}
      action={archive}
      onClose={onClose}
      onConfirm={() => archive.mutate(undefined, { onSuccess: onClose })}
    >
      <p>{isArchived ? t('admin.archivingAbout') : t('admin.bringingBackAbout')}</p>
    </ConfirmDialog>
  );
};

const DIALOGS = { send: SendDialog, withdraw: WithdrawDialog, delete: DeleteDialog, archive: ArchiveDialog };

/** While one is on its way, its numbers are read again every few seconds. */
const EVERY_MS = 4000;
const whileSending = {
  refetchInterval: ({ state }) =>
    [state.data?.data ?? []].flat().some(({ status }) => status === 'sending') && EVERY_MS,
};

/** What can be done with an announcement where it stands now, with the dialogs that ask first. */
function Tools({ item, onDeleted }) {
  const [open, setOpen] = useState(null);
  const Open = DIALOGS[open];
  const close = () => setOpen(null);
  const { status } = item;
  const isDraft = status === 'draft';
  const canSend = isDraft || status === 'failed';
  return (
    <span className="mt-auto flex flex-wrap gap-2">
      {canSend && (
        <Button onClick={() => setOpen('send')}>
          {status === 'failed'
            ? t('common.tryAgain')
            : item.audience.kind === 'everyone'
              ? t('admin.sendToAllUsers')
              : t('common.send')}
        </Button>
      )}
      {isDraft && (
        <>
          <Button variant="quiet" onClick={() => setOpen('draft')}>
            {t('admin.edit')}
          </Button>
          <Button variant="quiet" onClick={() => setOpen('delete')}>
            {t('common.delete')}
          </Button>
        </>
      )}
      {['sending', 'sent', 'failed'].includes(status) && (
        <Button variant="quiet" onClick={() => setOpen('withdraw')}>
          {t('admin.withdraw')}
        </Button>
      )}
      {['sent', 'failed', 'withdrawn'].includes(status) && (
        <Button variant="quiet" onClick={() => setOpen('archive')}>
          {item.isArchived ? t('admin.bringBack') : t('admin.archive')}
        </Button>
      )}
      {open === 'draft' && <DraftDialog draft={item} onClose={close} />}
      {Open && (
        <Open
          item={item}
          onClose={() => {
            close();
            if (open === 'delete') onDeleted?.();
          }}
        />
      )}
    </span>
  );
}

const Marks = ({ item }) => (
  <span className="flex flex-wrap items-center gap-1.5">
    <Badge tone="green">{ANNOUNCEMENT_TYPES[item.type]}</Badge>
    {PRIORITY_TONES[item.priority] && (
      <Badge tone={PRIORITY_TONES[item.priority]}>{PRIORITIES[item.priority]}</Badge>
    )}
  </span>
);

const share = ({ read, recipients }) => recipients > 0 && ` (${Math.round((read / recipients) * 100)}%)`;

function AnnouncementCard({ item, roles, maySend }) {
  return (
    <Panel title={item.title} action={<StatusBadge status={item.status} words={DRAFTS} />} className="h-full">
      <Marks item={item} />
      <p className="line-clamp-3 text-body break-words whitespace-pre-line">{item.body}</p>
      <p className="text-small text-ink-muted">
        {t('admin.audienceByCreatedbySentat', {
          audience: describe(item.audience, roles),
          createdBy: item.createdBy,
          sentAt: formatMoment(item.sentAt ?? item.createdAt),
        })}
      </p>
      {['sending', 'sent', 'failed'].includes(item.status) && (
        <p className="text-body font-semibold">
          {t('admin.deliveredAndRead', {
            recipients: formatNumber(item.recipients),
            read: formatNumber(item.read),
            share: share(item),
          })}
        </p>
      )}
      <Link
        to={`/admin/announcements/${item.id}`}
        className="self-start text-body font-bold text-brand-green hover:underline"
      >
        {t('admin.viewDetails')}
      </Link>
      {maySend && <Tools item={item} />}
    </Panel>
  );
}

export function AnnouncementsPage() {
  const { user } = useMe();
  const roles = useRoleNames();
  const [values, set] = useListQuery(['view']);
  const query = useAdmin('/announcements', values, whileSending);
  const [isWriting, setWriting] = useState(false);
  const maySend = can(user, 'announcements.send');
  const isArchive = values.view === 'archived';
  return (
    <>
      <AdminHead title={t('admin.announcements')} about={t('admin.shortMessagesToMembersIn')}>
        <Button variant="quiet" onClick={() => set({ view: isArchive ? undefined : 'archived' })}>
          {isArchive ? t('admin.currentAnnouncements') : t('admin.archived')}
        </Button>
        {maySend && <Button onClick={() => setWriting(true)}>{t('admin.newAnnouncement')}</Button>}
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
                    <AnnouncementCard item={item} roles={roles} maySend={maySend} />
                  </li>
                ))}
              </ul>
            ) : (
              <StateCard
                icon="campaign"
                title={isArchive ? t('admin.nothingArchived') : t('admin.noAnnouncementsYet')}
              />
            )}
            <Pager meta={{ ...meta, total: undefined }} onPage={(page) => set({ page })} />
          </>
        )}
      </Loaded>
      {isWriting && <DraftDialog onClose={() => setWriting(false)} />}
    </>
  );
}

/** Only what is known: Firebase says that it took a message, never that it arrived. */
function Delivery({ item, hasPush }) {
  const push = item.delivery?.push;
  const cards = [
    [t('admin.recipients'), 'group', item.recipients, t('admin.recipientsAbout')],
    [t('admin.haveRead'), 'visibility', item.read],
    ...(push
      ? [
          [t('admin.pushDevices'), 'devices', push.devices, t('admin.pushDevicesAbout')],
          [t('admin.pushAccepted'), 'check', push.accepted, t('admin.pushAcceptedAbout')],
          [t('admin.pushShown'), 'notifications', push.shown, t('admin.pushShownAbout')],
          [t('admin.pushFailed'), 'close', push.failed],
          [t('admin.pushUnknown'), 'help', push.unknown, t('admin.pushUnknownAbout')],
        ]
      : []),
  ];
  return (
    <Panel title={t('admin.delivery')}>
      {item.status === 'failed' && <Notice tone="error">{t('admin.sendingStopped')}</Notice>}
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {cards.map(([label, icon, value, note]) => (
          <li key={label}>
            <MetricCard label={label} icon={icon} value={value} note={note} />
          </li>
        ))}
      </ul>
      {!hasPush && <Notice>{t('admin.pushIsNotSetUp')}</Notice>}
      {hasPush && item.status === 'sent' && push?.devices === 0 && (
        <Notice>{t('admin.nobodyHasPush')}</Notice>
      )}
    </Panel>
  );
}

export function AnnouncementDetailPage() {
  const { id } = useParams();
  const { user } = useMe();
  const roles = useRoleNames();
  const navigate = useNavigate();
  const query = useAdmin(`/announcements/${id}`, {}, whileSending);
  return (
    <>
      <AdminHead title={t('notifications.announcement')}>
        <Button to="/admin/announcements" variant="quiet">
          {t('admin.allAnnouncements')}
        </Button>
      </AdminHead>
      <Loaded query={query} title={t('admin.theAnnouncements')}>
        {(item, { meta }) => (
          <div className="grid items-start gap-4 xl:grid-cols-2">
            <AnnouncementView item={item} />
            <div className="flex min-w-0 flex-col gap-4">
              <Panel title={t('common.details')} action={<StatusBadge status={item.status} words={DRAFTS} />}>
                <p className="text-body">{describe(item.audience, roles)}</p>
                <p className="text-small text-ink-muted">
                  {t('admin.writtenByWhen', { name: item.createdBy, when: formatMoment(item.createdAt) })}
                </p>
                {item.sentAt && item.sentBy && (
                  <p className="text-small text-ink-muted">
                    {t('admin.sentByWhen', { name: item.sentBy, when: formatMoment(item.sentAt) })}
                  </p>
                )}
                {can(user, 'announcements.send') && (
                  <Tools item={item} onDeleted={() => navigate('/admin/announcements', { replace: true })} />
                )}
              </Panel>
              {item.status !== 'draft' && <Delivery item={item} hasPush={meta.hasPush} />}
            </div>
          </div>
        )}
      </Loaded>
    </>
  );
}
