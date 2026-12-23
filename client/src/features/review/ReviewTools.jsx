import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';
import { ReasonForm } from '../moderation/ReasonForm.jsx';
import { trackPath } from '../submissions/submission.js';
import { STATUS } from './kinds.js';

const resubmit = 'Edit it to send it for another check.';
const NOTES = {
  pending: 'We check everything new or changed before others can see it.',
  approved: 'Everyone can see it. If you edit it, it is checked again before it reappears.',
  rejected: resubmit,
  hidden: resubmit,
};
const DECIDED = {
  approved: 'Approved successfully!',
  rejected: 'Sent back to its owner.',
  hidden: 'Hidden successfully!',
};
const listsOf = (kind) => [[kind.list], ['promotions'], ['promotion'], ['home'], ['moderation']];

function OwnerTools({ item, kind, warning }) {
  const navigate = useNavigate();
  const { status, note } = item.review;
  const remove = useAction(() => apiSend('DELETE', `${kind.api}/${item.id}`), {
    // Not this item's own page: it would ask for something that is gone.
    refresh: listsOf(kind).filter(([key]) => key !== kind.key),
    done: 'Deleted successfully!',
  });
  const leave = () => navigate(`/activity?tab=${kind.list}`, { replace: true });
  return (
    <section aria-label={`Your ${kind.noun}`} className={toolsClass}>
      <p className="text-body font-bold">{STATUS[status]}</p>
      {note && <p className="text-body break-words">Reason: {note}</p>}
      <p className="text-small text-ink-muted">{(status === 'approved' && warning) || NOTES[status]}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button to={trackPath(kind.key, item.id)} variant="soft">
          Track status
        </Button>
        <Button to={`${kind.page}/${item.id}/edit`} variant="quiet">
          Edit
        </Button>
        <ConfirmButton
          label="Delete"
          question={`Delete this ${kind.noun}?`}
          disabled={remove.isPending}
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
  const { status, version } = item.review;
  const refusal =
    status === 'approved'
      ? { decision: 'hidden', label: 'Hide it' }
      : { decision: 'rejected', label: 'Send back' };
  const review = useAction(
    (body) => apiSend('PATCH', `${kind.api}/${item.id}/review`, { ...body, version }),
    { refresh: [[kind.key, item.id], ...listsOf(kind)], done: (_answer, { decision }) => DECIDED[decision] },
  );

  return (
    <section aria-label="Review" className={toolsClass}>
      <p className="text-body font-bold">Admin: {STATUS[status]}</p>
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
              Approve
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
