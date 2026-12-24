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
import { t } from '../../i18n/t.js';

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
          {t('listings.showPhoneNumber')}
        </Button>
        <FormError error={contact.error} />
      </>
    );
  }
  const text = encodeURIComponent(t('listings.hiISawTitleOn', { title: listing.title }));
  return (
    <div className="flex flex-wrap gap-2">
      <Button href={`tel:${phone}`} size="lg" className="whitespace-nowrap">
        <Icon name="call" size={18} />
        {t('listings.callPhone', { phone })}
      </Button>
      <Button
        href={`https://wa.me/${phone.slice(1)}?text=${text}`}
        target="_blank"
        rel="noreferrer"
        variant="quiet"
        size="lg"
      >
        {t('listings.whatsapp')}
      </Button>
    </div>
  );
}

const NOTES = {
  active: () => t('listings.thisIsYourListingEveryone'),
  closed: (type) => t('listings.markedClosedOnlyYouCan', { closed: type.closed }),
  pending: () => t('listings.waitingForApprovalWeCheck'),
  rejected: () => t('listings.thisNeedsChangesEditIt'),
  hidden: ({ isChecked }) =>
    t('listings.aModeratorHidThisListing', { isChecked: isChecked ? ' ' + t('common.editItToSendIt') : '' }),
};

function DeleteListing({ listing, next, disabled }) {
  const navigate = useNavigate();
  const remove = useDelete('listing', listing.id);
  return (
    <>
      <DeleteButton
        what={t('listings.thisListing')}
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
    done: t('common.listingUpdatedSuccessfully'),
  });
  return (
    <div className={toolsClass}>
      <p className="text-small font-bold text-ink-muted">
        {NOTES[listing.status]({ ...type, isChecked: isRental(listing.type) })}
      </p>
      {listing.reviewNote && (
        <p className="text-body break-words">
          {t('listings.reasonReviewnote', { reviewNote: listing.reviewNote })}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button to={trackPath('listing', listing.id)} variant="soft">
          {t('common.trackStatus')}
        </Button>
        <EditButton to={`/listings/${listing.id}/edit`} />
        {['active', 'closed'].includes(listing.status) && (
          <Button
            disabled={setStatus.isPending}
            onClick={() => setStatus.mutate(isActive ? 'closed' : 'active')}
            variant="quiet"
          >
            {isActive
              ? t('common.markAsClosed', { closed: type.closed.toLowerCase() })
              : t('common.showItAgain')}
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
