import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { ReasonForm } from '../moderation/ReasonForm.jsx';
import { trackPath } from '../submissions/submission.js';
import { useDelete } from '../submissions/useDelete.js';
import { STATUS } from './kinds.js';
import { useDecision } from './useReviewed.js';
import { t, words } from '../../i18n/t.js';

const NOTES = words({
  pending: 'review.weCheckEverythingNewOr',
  approved: 'review.everyoneCanSeeItIf',
  rejected: 'common.editItToSendIt',
  hidden: 'common.editItToSendIt',
});

export function OwnerTools({ item, kind, warning }) {
  const navigate = useNavigate();
  const { status, note } = item.review;
  const remove = useDelete(kind.key, item.id);
  const leave = () => navigate(`/activity?tab=${kind.list}`, { replace: true });
  return (
    <section aria-label={t('review.yourNoun', { noun: kind.noun })} className={toolsClass}>
      <p className="text-body font-bold">{STATUS[status]}</p>
      {note && <p className="text-body break-words">{t('review.reasonNote', { note })}</p>}
      <p className="text-small text-ink-muted">{(status === 'approved' && warning) || NOTES[status]}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button to={trackPath(kind.key, item.id)} variant="soft">
          {t('common.trackStatus')}
        </Button>
        <EditButton to={`${kind.page}/${item.id}/edit`} />
        <DeleteButton
          what={t('common.thisNoun', { noun: kind.noun })}
          isBusy={remove.isPending}
          onConfirm={() => remove.mutate(undefined, { onSuccess: leave })}
        />
      </div>
      <FormError error={remove.error} />
    </section>
  );
}

/** Approve, or send back or hide with a reason the owner can read. */
function AdminTools({ item, kind }) {
  const [isRefusing, setRefusing] = useState(false);
  const { status } = item.review;
  const refusal =
    status === 'approved'
      ? { decision: 'hidden', label: t('common.hideIt') }
      : { decision: 'rejected', label: t('common.sendBack') };
  const review = useDecision(kind, item);

  return (
    <section aria-label={t('common.review')} className={toolsClass}>
      <p className="text-body font-bold">{t('review.adminStatus', { status: STATUS[status] })}</p>
      {isRefusing ? (
        <ReasonForm
          label={refusal.label}
          action={review}
          onSend={(note) => review.mutate({ decision: refusal.decision, note })}
          onCancel={() => setRefusing(false)}
        />
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== 'approved' && (
            <Button disabled={review.isPending} onClick={() => review.mutate({ decision: 'approved' })}>
              {t('common.approve')}
            </Button>
          )}
          {(status === 'approved' || status === 'pending') && (
            <Button onClick={() => setRefusing(true)} variant="quiet">
              {refusal.label}
            </Button>
          )}
        </div>
      )}
      <FormError error={review.error} />
    </section>
  );
}

/** What the owner and admins see on an item's page; nothing for everyone else. */
export function ReviewTools({ item, kind, warning }) {
  if (!item.review) return null; // the API says who may decide about this one
  return (
    <>
      {item.isMine && <OwnerTools item={item} kind={kind} warning={warning} />}
      {item.review.canReview && <AdminTools key={item.review.version} item={item} kind={kind} />}
    </>
  );
}
