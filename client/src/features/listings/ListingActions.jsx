import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { isRental } from '../../config/rentals.js';
import { apiSend } from '../../lib/api.js';
import { trackPath } from '../submissions/submission.js';
import { useDelete } from '../submissions/useDelete.js';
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
          className="w-fit"
        >
          <Icon name="call" size={18} />
          Show phone number
        </Button>
        <FormError error={contact.error} />
      </>
    );
  }
  const text = encodeURIComponent(`Hi, I saw "${listing.title}" on Mana Tenali. Is it still available?`);
  return (
    <div className="flex flex-wrap gap-2">
      <Button href={`tel:${phone}`} size="lg" className="whitespace-nowrap">
        <Icon name="call" size={18} />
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
  pending: () => 'Waiting for approval. We check it before others can see it.',
  rejected: () => 'This needs changes. Edit it to send it for another check.',
  hidden: ({ isChecked }) =>
    `A moderator hid this listing. Only you can see it.${isChecked ? ' Edit it to send it for another check.' : ''}`,
};

function DeleteListing({ listing, next, disabled }) {
  const navigate = useNavigate();
  const remove = useDelete('listing', listing.id);
  return (
    <>
      <DeleteButton
        what="this listing"
        isBusy={remove.isPending}
        disabled={disabled}
        onConfirm={() => remove.mutate(undefined, { onSuccess: () => navigate(next, { replace: true }) })}
      />
      <FormError error={remove.error} />
    </>
  );
}

export function OwnerTools({ listing, type }) {
  const isActive = listing.status === 'active';
  const setStatus = useAction((status) => apiSend('PATCH', `/listings/${listing.id}/status`, { status }), {
    refresh: [['listing'], ['listings'], ['home'], ['search'], ['saved']],
    done: 'Listing updated successfully!',
  });
  return (
    <div className={toolsClass}>
      <p className="text-small font-bold text-ink-muted">
        {NOTES[listing.status]({ ...type, isChecked: isRental(listing.type) })}
      </p>
      {listing.reviewNote && <p className="text-body break-words">Reason: {listing.reviewNote}</p>}
      <div className="flex flex-wrap items-center gap-2">
        <Button to={trackPath('listing', listing.id)} variant="soft">
          Track status
        </Button>
        <EditButton to={`/listings/${listing.id}/edit`} />
        {['active', 'closed'].includes(listing.status) && (
          <Button
            disabled={setStatus.isPending}
            onClick={() => setStatus.mutate(isActive ? 'closed' : 'active')}
            variant="quiet"
          >
            {isActive ? `Mark as ${type.closed.toLowerCase()}` : 'Show it again'}
          </Button>
        )}
        <DeleteListing
          listing={listing}
          next={`/activity?tab=${listing.type === 'product' ? 'listings' : 'rentals'}`}
          disabled={setStatus.isPending}
        />
      </div>
      <FormError error={setStatus.error} />
    </div>
  );
}
