import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { apiSend } from '../../lib/api.js';
import { useAction, useGuard } from '../auth/useAuth.js';

/** The seller's number, asked for one listing at a time by signed-in people. */
export function Contact({ listing }) {
  const guard = useGuard();
  const contact = useAction(() => apiSend('POST', `/listings/${listing.id}/contact`));
  const phone = contact.data?.data.phone;
  if (!phone) {
    return (
      <>
        <Button
          disabled={contact.isPending}
          onClick={() => guard(() => contact.mutate())}
          size="lg"
          className="w-full"
        >
          Show phone number
        </Button>
        <FormError error={contact.error} />
      </>
    );
  }
  const text = encodeURIComponent(`Hi, I saw "${listing.title}" on Mana Tenali. Is it still available?`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button href={`tel:${phone}`} size="lg" className="flex-1 whitespace-nowrap">
        Call {phone}
      </Button>
      <Button
        href={`https://wa.me/${phone.slice(1)}?text=${text}`}
        target="_blank"
        rel="noreferrer"
        variant="quiet"
        size="lg"
      >
        WhatsApp
      </Button>
    </div>
  );
}

const NOTES = {
  active: () => 'This is your listing. Everyone can see it.',
  closed: (type) => `Marked "${type.closed}". Only you can see it.`,
  hidden: (type, isChecked) =>
    `A moderator hid this listing. Only you can see it.${isChecked ? ' Edit it to send it for another check.' : ''}`,
  pending: () => 'Waiting for approval. We check every rental before others can see it.',
  rejected: () => 'Needs changes. Edit it to send it for another check.',
};

export function DeleteListing({ listing, next, disabled }) {
  const navigate = useNavigate();
  const remove = useAction(() => apiSend('DELETE', `/listings/${listing.id}`), {
    refresh: [['listings'], ['home'], ['moderation']],
  });
  return (
    <>
      <ConfirmButton
        label="Delete"
        question="Delete this listing?"
        disabled={disabled || remove.isPending}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate(next, { replace: true }) })}
      />
      <FormError error={remove.error} />
    </>
  );
}

export function OwnerTools({ listing, type }) {
  const isActive = listing.status === 'active';
  const setStatus = useAction((status) => apiSend('PATCH', `/listings/${listing.id}/status`, { status }), {
    refresh: [['listing'], ['listings'], ['home']],
  });
  return (
    <div className={toolsClass}>
      <p className="text-small font-bold text-ink-muted">{NOTES[listing.status](type, listing.review)}</p>
      {listing.review?.note && <p className="text-body break-words">Reason: {listing.review.note}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button to={`/listings/${listing.id}/edit`} variant="quiet">
          Edit
        </Button>
        {['active', 'closed'].includes(listing.status) && (
          <Button
            disabled={setStatus.isPending}
            onClick={() => setStatus.mutate(isActive ? 'closed' : 'active')}
            variant="quiet"
          >
            {isActive ? `Mark as ${type.closed.toLowerCase()}` : 'Show it again'}
          </Button>
        )}
        <DeleteListing listing={listing} next="/activity" disabled={setStatus.isPending} />
      </div>
      <FormError error={setStatus.error} />
    </div>
  );
}
