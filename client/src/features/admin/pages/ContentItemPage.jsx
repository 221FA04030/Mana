import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Button, TextLink } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { FormError } from '../../../components/Field.jsx';
import { Gallery } from '../../../components/Gallery.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { CONTENT } from '../../../config/content.js';
import { menuToText } from '../../../config/streetFood.js';
import { can, moduleOf } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { formatDay, formatPrice } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { FORMS } from '../contentFields.js';
import { PROMOTIONS, SECTION } from '../nav.js';
import { CarouselPanel } from '../ui/CarouselPanel.jsx';
import { AdminHead, ConfirmDialog, Loaded, Panel, StatusBadge } from '../ui/parts.jsx';
import { History, Notes } from '../ui/Notes.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { formatMoment, formatNumber } from '../words.js';
import { t } from '../../../i18n/t.js';
import { localityName } from '../../../config/localities.js';

/** A stored value as people read it. */
function shown({ name, kind, options, label }, value) {
  if (value === null || value === '') return null;
  if (name === 'locality') return localityName(value);
  if (kind === 'menu') return menuToText(value) || null;
  if (options) return options[String(value)] ?? String(value);
  if (kind === 'time') return formatMoment(value);
  if (kind === 'day') return formatDay(value);
  if (/price|salary/i.test(name) && label.includes('₹'))
    return value === 0 ? t('common.free') : formatPrice(value);
  return String(value);
}
const plainLabel = (label) => label.replace(/ \([^)]*\)/, '').replace(/\?$/, '');

/** Only what fits the item as it is now: something live is hidden, something hidden is brought back. */
function stepsFor({ kind, status, available, closedAs, may }) {
  const isLive = ['published', 'active', 'approved'].includes(status);
  const isChecked = kind !== 'post' && ['pending', 'rejected'].includes(status);
  return [
    may.approve && isChecked && { step: 'approve', label: t('common.approve'), variant: 'primary' },
    may.approve &&
      status === 'pending' && {
        step: 'reject',
        label: t('admin.askForChanges'),
        title: t('admin.sendItBackForChanges'),
        text: t('admin.theOwnerReadsYourReason'),
      },
    may.approve &&
      status !== 'hidden' && {
        step: 'hide',
        label: isChecked ? t('admin.rejectAndHide') : t('admin.hide'),
        title: t('admin.hideThisFromEveryone'),
        text: t('admin.onlyItsOwnerAndStaff'),
        isDanger: true,
      },
    may.approve &&
      status === 'hidden' && { step: 'restore', label: t('common.bringItBack'), variant: 'primary' },
    may.update && kind === 'listing' && isLive && { step: 'close', label: t('admin.markSoldOrRented') },
    may.update &&
      kind === 'listing' &&
      status === 'closed' && { step: 'reopen', label: t('admin.listItAgain') },
    may.update && kind === 'job' && isLive && !closedAs && { step: 'close', label: t('jobs.closeJob') },
    may.update && kind === 'job' && closedAs && { step: 'reopen', label: t('jobs.openAgain') },
    may.update && available === true && { step: 'unavailable', label: t('admin.markNotAvailable') },
    may.update && available === false && { step: 'available', label: t('admin.markAvailable') },
  ].filter(Boolean);
}

function Actions({ item, module }) {
  const navigate = useNavigate();
  const [asking, setAsking] = useState(null);
  const path = `/admin/content/${module}/${item.id}`;
  const change = useAdminAction((body) => apiSend('POST', `${path}/status`, body));
  const remove = useAdminAction(() => apiSend('DELETE', path), t('common.deletedSuccessfully'));
  const { to, noun } = SECTION[module];
  const steps = stepsFor(item);
  const send = (step, note, options) =>
    change.mutate({ step, note, version: step === 'approve' ? item.version : undefined }, options);
  const isAnything = steps.length > 0 || item.may.update || item.may.delete;
  if (!isAnything) return <p className="text-small text-ink-muted">{t('admin.yourRoleCanLookAt')}</p>;
  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2">
        {steps.map((one) => (
          <Button
            key={one.step}
            variant={one.variant ?? 'quiet'}
            disabled={change.isPending}
            onClick={() => (one.title ? setAsking(one) : send(one.step))}
          >
            {one.label}
          </Button>
        ))}
        {item.may.update && (
          <Button to={`${to}/${item.id}/edit`} variant="quiet">
            {t('admin.edit')}
          </Button>
        )}
        {item.may.delete && (
          <Button variant="danger" onClick={() => setAsking('delete')}>
            {t('common.delete')}
          </Button>
        )}
      </div>
      {!asking && <FormError error={change.error} />}
      {asking?.step && (
        <ConfirmDialog
          title={asking.title}
          confirm={asking.label}
          isDanger={asking.isDanger}
          reason={{ label: t('common.reasonForTheOwner') }}
          action={change}
          onClose={() => {
            change.reset();
            setAsking(null);
          }}
          onConfirm={({ reason }) => send(asking.step, reason, { onSuccess: () => setAsking(null) })}
        >
          <p>{asking.text}</p>
        </ConfirmDialog>
      )}
      {asking === 'delete' && (
        <ConfirmDialog
          title={t('admin.deleteThisNounForGood', { noun })}
          confirm={t('common.delete')}
          isDanger
          action={remove}
          onClose={() => setAsking(null)}
          onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate(to, { replace: true }) })}
        >
          <p>{t('admin.itGoesWithItsPhotos')}</p>
        </ConfirmDialog>
      )}
    </div>
  );
}

function Item({ item, module }) {
  const { user } = useMe();
  const { icon, label } = SECTION[module];
  const { fields, owner, copies } = item;
  const isText = module === 'community';
  const description = isText ? fields.text : fields.description;
  const rows = FORMS[module].fields
    .filter(({ name }) => !['text', 'description', 'title', 'name'].includes(name))
    .map((field) => [plainLabel(field.label), shown(field, fields[field.name] ?? null)]);
  return (
    <>
      <AdminHead title={isText ? t('common.postByName', { name: owner.name }) : item.name} about={label}>
        <Button to={`${CONTENT[item.kind].page}/${item.id}`} variant="quiet">
          {t('admin.seeItOnTheSite')}
        </Button>
      </AdminHead>
      {item.reviewNote && (
        <Notice tone="warning">{t('admin.toldToTheOwnerReviewnote', { reviewNote: item.reviewNote })}</Notice>
      )}
      {item.reportCount > 0 && can(user, 'reports.view') && (
        <Notice tone="error">
          {t(item.reportCount === 1 ? 'admin.oneOpenReport' : 'admin.openReports', {
            count: item.reportCount,
          })}{' '}
          <TextLink to={`/admin/reports/${item.kind}/${item.id}`}>{t('admin.openTheCase')}</TextLink>
        </Notice>
      )}
      {copies.length > 0 && (
        <Notice tone="warning">
          {t('admin.possibleCopiesWithTheSame')}{' '}
          {copies.map(({ id, name, type }, i) => (
            <span key={id}>
              {i > 0 && ', '}
              <TextLink to={`/admin/${moduleOf(item.kind, type)}/${id}`}>{name}</TextLink>
            </span>
          ))}
        </Notice>
      )}
      <Panel>
        <p className="flex flex-wrap items-center gap-2">
          <StatusBadge status={item.status} isEnded={item.isEnded && item.status === 'approved'} />
          <span className="text-small text-ink-muted">
            {t('admin.addedCreatedatChangedUpdatedat', {
              createdAt: formatMoment(item.createdAt),
              updatedAt: formatMoment(item.updatedAt),
            })}
          </span>
        </p>
        <Actions item={item} module={module} />
      </Panel>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t('common.details')}>
          {item.photos.length > 0 && (
            <Gallery photos={item.photos} name={item.name} type={{ icon, tile: 'green' }} />
          )}
          {description && <p className="text-body whitespace-pre-line break-words">{description}</p>}
          <Facts
            rows={[
              [
                t('common.owner'),
                can(user, 'users.view') ? (
                  <TextLink to={`/admin/users/${owner.id}`}>{owner.name}</TextLink>
                ) : (
                  owner.name
                ),
              ],
              ...rows,
              [t('admin.viewsCounted'), formatNumber(item.viewCount)],
              [t('common.likes2'), item.likeCount === null ? null : formatNumber(item.likeCount)],
              [
                t('common.comments2'),
                item.commentCount === null ? null : (
                  <TextLink to={`/admin/moderation?post=${item.id}`}>
                    {formatNumber(item.commentCount)}
                  </TextLink>
                ),
              ],
            ]}
          />
        </Panel>
        <div className="flex min-w-0 flex-col gap-4">
          {PROMOTIONS.includes(module) && (
            <CarouselPanel item={item} path={`/admin/content/${module}/${item.id}`} />
          )}
          <Notes notes={item.notes} path={`/content/${module}/${item.id}`} mayAdd={item.may.approve} />
          <History history={item.history} />
        </div>
      </div>
    </>
  );
}

export function ContentItemPage({ module }) {
  const { id } = useParams();
  const query = useAdmin(`/content/${module}/${id}`);
  return (
    <Loaded query={query} title={t('admin.thisNoun', { noun: SECTION[module].noun })}>
      {(item) => <Item key={item.id} item={item} module={module} />}
    </Loaded>
  );
}
