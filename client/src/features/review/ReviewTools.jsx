import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { Field, FormError } from '../../components/Field.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { useAction, useMe } from '../auth/useAuth.js';
import { STATUS } from './kinds.js';

const box = 'flex flex-col gap-2 rounded-2xl bg-surface-soft p-3';
const resubmit = 'Edit it to send it for another check.';
const NOTES = {
  pending: 'We check everything new or changed before others can see it.',
  approved: 'Everyone can see it. If you edit it, it is checked again before it reappears.',
  rejected: resubmit,
  hidden: resubmit,
};
const listsOf = (kind) => [[kind.list], ['promotions'], ['promotion'], ['home']];

function OwnerTools({ item, kind, warning }) {
  const navigate = useNavigate();
  const { status, note } = item.review;
  const remove = useAction(() => apiSend('DELETE', `${kind.api}/${item.id}`), {
    // Not this item's own page: it would ask for something that is gone.
    refresh: listsOf(kind).filter(([key]) => key !== kind.key),
  });
  const leave = () => navigate(`/activity?tab=${kind.list}`, { replace: true });
  return (
    <section aria-label={`Your ${kind.noun}`} className={box}>
      <p className="text-[13px] font-bold">{STATUS[status]}</p>
      {note && <p className="text-[13px] break-words">Reason: {note}</p>}
      <p className="text-[12px] text-ink-muted">{(status === 'approved' && warning) || NOTES[status]}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`${kind.page}/${item.id}/edit`} className={quietButton}>
          Edit
        </Link>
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
    { refresh: [[kind.key, item.id], ...listsOf(kind)] },
  );

  function onRefuse(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get('note');
    review.mutate({ decision: refusal.decision, note });
  }

  return (
    <section aria-label="Review" className={box}>
      <p className="text-[13px] font-bold">Admin: {STATUS[status]}</p>
      {isRefusing ? (
        <form noValidate onSubmit={onRefuse} className="flex flex-col gap-2">
          <Field
            label="Reason for the owner"
            name="note"
            maxLength={300}
            error={review.error?.fields?.note}
          />
          <span className="flex gap-2">
            <button type="submit" disabled={review.isPending} className={`${pillButton} disabled:opacity-60`}>
              {refusal.label}
            </button>
            <button type="button" onClick={() => setRefusing(false)} className={quietButton}>
              Cancel
            </button>
          </span>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== 'approved' && (
            <button
              type="button"
              disabled={review.isPending}
              onClick={() => review.mutate({ decision: 'approved' })}
              className={`${pillButton} disabled:opacity-60`}
            >
              Approve
            </button>
          )}
          {(status === 'approved' || status === 'pending') && (
            <button type="button" onClick={() => setRefusing(true)} className={quietButton}>
              {refusal.label}
            </button>
          )}
        </div>
      )}
      <FormError error={review.error} />
    </section>
  );
}

/** What the owner and admins see on an item's page; nothing for everyone else. */
export function ReviewTools({ item, kind, warning }) {
  const { user } = useMe();
  if (!item.review) return null;
  return (
    <>
      {item.isMine && <OwnerTools item={item} kind={kind} warning={warning} />}
      {user?.role === 'admin' && <AdminTools key={item.review.version} item={item} kind={kind} />}
    </>
  );
}
