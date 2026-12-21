import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { Field, FormError } from '../../components/Field.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { useAction } from '../auth/useAuth.js';

const box = 'flex flex-col gap-2 rounded-2xl bg-surface-soft p-3';
const LISTS = [['places'], ['home']];
export const PLACE_STATUS = {
  pending: 'Waiting for approval',
  approved: 'Live',
  rejected: 'Needs changes',
  hidden: 'Hidden by an admin',
};
const NOTES = {
  pending: 'We check every new or changed place before others can see it.',
  approved: 'Everyone can see it. If you edit it, it is checked again before it reappears.',
  rejected: 'Edit it to send it for another check.',
  hidden: 'Edit it to send it for another check.',
};

export function OwnerTools({ place }) {
  const navigate = useNavigate();
  const { status, note } = place.review;
  const remove = useAction(() => apiSend('DELETE', `/places/${place.id}`), { refresh: LISTS });
  const leave = () => navigate('/activity?tab=places', { replace: true });
  return (
    <section aria-label="Your place" className={box}>
      <p className="text-[13px] font-bold">{PLACE_STATUS[status]}</p>
      {note && <p className="text-[13px] break-words">Reason: {note}</p>}
      <p className="text-[12px] text-ink-muted">{NOTES[status]}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/places/${place.id}/edit`} className={quietButton}>
          Edit
        </Link>
        <ConfirmButton
          label="Delete"
          question="Delete this place?"
          disabled={remove.isPending}
          onConfirm={() => remove.mutate(undefined, { onSuccess: leave })}
        />
      </div>
      <FormError error={remove.error} />
    </section>
  );
}

/** For admins: approve, or send back or hide with a reason the owner can read. */
export function ReviewTools({ place }) {
  const [isRefusing, setRefusing] = useState(false);
  const { status, version } = place.review;
  const refusal =
    status === 'approved'
      ? { decision: 'hidden', label: 'Hide it' }
      : { decision: 'rejected', label: 'Send back' };
  const review = useAction((body) => apiSend('PATCH', `/places/${place.id}/review`, { ...body, version }), {
    refresh: [...LISTS, ['place', place.id]],
  });

  function onRefuse(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get('note');
    review.mutate({ decision: refusal.decision, note }, { onSuccess: () => setRefusing(false) });
  }

  return (
    <section aria-label="Review" className={box}>
      <p className="text-[13px] font-bold">Admin: {PLACE_STATUS[status]}</p>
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
