import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { cardClass } from '../../components/surfaces.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { apiSend } from '../../lib/api.js';
import { formatDay, formatPrice, joinParts } from '../../lib/format.js';
import { trackPath } from '../submissions/submission.js';
import { useAction } from '../auth/useAuth.js';
import { KINDS, STATUS } from '../review/kinds.js';

/** What the owner can do with it. `toggle` is there only for a listing that is live or closed. */
function ManageDialog({ title, page, track, api, lists, toggle, onClose }) {
  const refresh = [...lists, ['home'], ['moderation']];
  const setStatus = useAction((status) => apiSend('PATCH', `${api}/status`, { status }), {
    refresh: [['listing'], ...refresh],
    done: 'Listing updated successfully!',
  });
  const remove = useAction(() => apiSend('DELETE', api), { refresh, done: 'Deleted successfully!' });
  const isBusy = setStatus.isPending || remove.isPending;
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="flex flex-col gap-2">
        <Button to={page} variant="quiet" size="lg">
          View
        </Button>
        <Button to={track} variant="quiet" size="lg">
          Track Status
        </Button>
        <Button to={`${page}/edit`} variant="quiet" size="lg">
          Edit
        </Button>
        {toggle && (
          <Button
            variant="quiet"
            size="lg"
            disabled={isBusy}
            onClick={() => setStatus.mutate(toggle.status, { onSuccess: onClose })}
          >
            {toggle.label}
          </Button>
        )}
        <ConfirmButton
          label="Delete"
          question="Delete this for good?"
          variant="dangerSoft"
          size="lg"
          disabled={isBusy}
          onConfirm={() => remove.mutate(undefined, { onSuccess: onClose })}
        />
      </div>
      <FormError error={setStatus.error ?? remove.error} />
    </Dialog>
  );
}

/** One thing of the person's own: its photo, what it is, where it stands, and the menu to manage it. */
function ActivityRow({ title, imageUrl, icon, price, about, status, isLive, date, ...manage }) {
  const [isManaging, setManaging] = useState(false);
  return (
    <article className={`relative flex h-full gap-3 p-2.5 ${cardClass}`}>
      <Photo src={imageUrl} icon={icon} tile="green" className="h-28 w-28 rounded-control sm:w-36" />
      <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
        <h3 className="line-clamp-2 pr-9 text-reading leading-tight font-bold break-words">
          <Link to={manage.page} className="before:absolute before:inset-0 before:rounded-card">
            {title}
          </Link>
        </h3>
        {price && <p className="text-lead leading-tight font-extrabold text-brand-green">{price}</p>}
        {about && <p className="line-clamp-2 text-small leading-snug text-ink-muted">{about}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
          <Badge tone={isLive ? 'green' : 'amber'}>{status}</Badge>
          {date && (
            <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
              <Icon name="schedule" size={14} />
              {date}
            </span>
          )}
        </div>
      </div>
      <button
        type="button"
        aria-label={`Manage ${title}`}
        aria-haspopup="dialog"
        onClick={() => setManaging(true)}
        className="absolute top-1 right-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft"
      >
        <Icon name="more_vert" size={20} />
      </button>
      {isManaging && <ManageDialog title={title} {...manage} onClose={() => setManaging(false)} />}
    </article>
  );
}

const LISTING_STATUS = {
  active: 'Active',
  pending: 'Waiting for approval',
  rejected: 'Needs changes',
  hidden: 'Hidden by a moderator',
};

/** Something for sale or for rent. */
export function ListingRow({ item }) {
  const type = LISTING_TYPES[item.type];
  const isActive = item.status === 'active';
  const amount = item.price ?? item.pricePerDay ?? item.rentPerMonth;
  return (
    <ActivityRow
      title={item.title ?? item.name}
      imageUrl={item.imageUrl}
      icon={type.icon}
      price={`${formatPrice(amount)}${type.per}`}
      about={item.description || item.locality}
      status={LISTING_STATUS[item.status] ?? type.closed}
      isLive={isActive}
      date={formatDay(item.createdAt)}
      page={`/listings/${item.id}`}
      track={trackPath('listing', item.id)}
      api={`/listings/${item.id}`}
      lists={[['listings']]}
      toggle={
        ['active', 'closed'].includes(item.status) && {
          status: isActive ? 'closed' : 'active',
          label: isActive ? `Mark as ${type.closed.toLowerCase()}` : 'Show it again',
        }
      }
    />
  );
}

/** A business, event or offer: things an admin approves. */
function ReviewedRow({ item, kind, ...rest }) {
  const isOver = item.endsAt && new Date(item.endsAt) <= new Date();
  const isLive = item.status === 'approved' && !isOver;
  return (
    <ActivityRow
      title={item.title ?? item.name}
      imageUrl={item.imageUrl}
      status={isLive ? 'Active' : isOver ? 'Ended' : STATUS[item.status]}
      isLive={isLive}
      page={`${kind.page}/${item.id}`}
      track={trackPath(kind.key, item.id)}
      api={`${kind.api}/${item.id}`}
      lists={[[kind.list], ['promotions'], ['promotion']]}
      {...rest}
    />
  );
}

export const PlaceRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.place}
    icon="storefront"
    about={joinParts(item.category ?? item.trade, item.address ?? item.locality)}
  />
);

export const EventRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.event}
    icon="celebration"
    price={item.price === 0 ? 'Free' : item.price && formatPrice(item.price)}
    about={joinParts(item.venue, item.locality)}
    date={formatDay(item.startsAt)}
  />
);

export const PromotionRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.promotion}
    icon="campaign"
    price={
      item.offerPrice ? formatPrice(item.offerPrice) : item.discountPercent && `${item.discountPercent}% off`
    }
    about={item.subtitle}
    date={`Until ${formatDay(item.endsAt)}`}
  />
);
