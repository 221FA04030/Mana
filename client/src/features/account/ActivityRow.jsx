import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { cardClass } from '../../components/surfaces.js';
import { CONTENT } from '../../config/content.js';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { salaryOf } from '../../config/jobs.js';
import { FOOD_CATEGORIES } from '../../config/streetFood.js';
import { TOPICS } from '../../config/topics.js';
import { apiSend } from '../../lib/api.js';
import { formatDay, formatPrice, joinParts } from '../../lib/format.js';
import { trackPath } from '../submissions/submission.js';
import { useDelete } from '../submissions/useDelete.js';
import { useAction } from '../auth/useAuth.js';
import { JobActions } from '../jobs/JobTools.jsx';
import { KINDS, STATUS } from '../review/kinds.js';
import { counted, fromServer, t, words } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

/** What else the owner can do with it. `toggle` is there only for a listing that is live or closed, `tools(onClose)` for a job. */
function ManageDialog({ title, page, track, toggle, tools, onClose }) {
  const setStatus = useAction((status) => apiSend('PATCH', `${page}/status`, { status }), {
    refresh: [['listing'], ['listings'], ['home'], ['search'], ['saved']],
    done: t('common.listingUpdatedSuccessfully'),
  });
  return (
    <Dialog title={title} onClose={onClose}>
      <div className="flex flex-col gap-2">
        <Button to={page} variant="quiet" size="lg">
          {t('common.view')}
        </Button>
        <Button to={track} variant="quiet" size="lg">
          {t('account.trackStatus')}
        </Button>
        {tools?.(onClose)}
        {toggle && (
          <Button
            variant="quiet"
            size="lg"
            isBusy={setStatus.isPending}
            onClick={() => setStatus.mutate(toggle.status, { onSuccess: onClose })}
          >
            {toggle.label}
          </Button>
        )}
      </div>
      <FormError error={setStatus.error} />
    </Dialog>
  );
}

/**
 * One thing of the person's own: its photo, what it is, where it stands and when it was posted, with Edit and Delete
 * under it. `page` is missing for what can no longer be opened or edited; `track` opens the menu with the rest.
 */
function ActivityRow({
  kind,
  id,
  title,
  imageUrl,
  icon,
  price,
  about,
  status,
  isLive,
  postedAt,
  page,
  track,
  toggle,
  tools,
}) {
  const [isManaging, setManaging] = useState(false);
  const remove = useDelete(kind, id);
  return (
    <article className={`relative flex h-full flex-col gap-2.5 p-2.5 ${cardClass}`}>
      <div className="flex flex-1 gap-3">
        <Photo src={imageUrl} icon={icon} tile="green" className="h-24 w-24 rounded-control sm:w-32" />
        <div className="flex min-w-0 flex-1 flex-col gap-1 py-0.5">
          <h3
            className={`line-clamp-2 text-reading leading-tight font-bold break-words ${track ? 'pr-9' : ''}`}
          >
            {page ? (
              <Link to={page} className="before:absolute before:inset-0 before:rounded-card">
                {title}
              </Link>
            ) : (
              title
            )}
          </h3>
          {price && <p className="text-lead leading-tight font-extrabold text-brand-green">{price}</p>}
          {about && <p className="line-clamp-2 text-small leading-snug text-ink-muted">{about}</p>}
          <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1 pt-1">
            <Badge tone={isLive ? 'green' : 'amber'}>{status}</Badge>
            {postedAt && (
              <span className="inline-flex items-center gap-1 text-caption text-ink-muted">
                <Icon name="schedule" size={14} />
                {t('account.postedPostedat', { postedAt: formatDay(postedAt) })}
              </span>
            )}
          </div>
        </div>
      </div>
      {/* Above the link that covers the card. */}
      <div
        role="group"
        aria-label={t('account.changeTitle', { title })}
        className="relative flex gap-2 border-t border-border pt-2.5"
      >
        {page && <EditButton to={`${page}/edit`} variant="soft" size="sm" className="min-h-9 flex-1" />}
        <DeleteButton
          what={t('common.thisNoun', { noun: CONTENT[kind].noun })}
          variant="dangerSoft"
          size="sm"
          className="min-h-9 flex-1"
          isBusy={remove.isPending}
          onConfirm={() => remove.mutate()}
        />
      </div>
      {track && (
        <button
          type="button"
          aria-label={t('account.manageTitle', { title })}
          aria-haspopup="dialog"
          onClick={() => setManaging(true)}
          className="absolute top-1 right-1 inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft"
        >
          <Icon name="more_vert" size={20} />
        </button>
      )}
      {isManaging && (
        <ManageDialog
          title={title}
          page={page}
          track={track}
          toggle={toggle}
          tools={tools}
          onClose={() => setManaging(false)}
        />
      )}
    </article>
  );
}

/** A community post. One that a moderator hid has no page any more: it can only be deleted. */
export const PostRow = ({ item }) => (
  <ActivityRow
    kind="post"
    id={item.id}
    title={item.text}
    imageUrl={item.imageUrl}
    icon="article"
    about={joinParts(
      TOPICS[item.topic],
      localityName(item.locality),
      counted(item.likeCount, 'like', 'likes'),
      counted(item.commentCount, 'comment', 'comments'),
    )}
    status={item.isHidden ? t('account.hiddenByAModerator') : t('common.published')}
    isLive={!item.isHidden}
    postedAt={item.createdAt}
    page={item.isHidden ? undefined : `/posts/${item.id}`}
  />
);

const LISTING_STATUS = words({
  active: 'common.active',
  pending: 'common.waitingForApproval',
  rejected: 'common.needsChanges',
  hidden: 'account.hiddenByAModerator',
});

/** Something for sale or for rent. */
export function ListingRow({ item }) {
  const type = LISTING_TYPES[item.type];
  const isActive = item.status === 'active';
  const amount = item.price ?? item.pricePerDay ?? item.rentPerMonth;
  return (
    <ActivityRow
      kind="listing"
      id={item.id}
      title={item.title ?? item.name}
      imageUrl={item.imageUrl}
      icon={type.icon}
      price={`${formatPrice(amount)}${type.per}`}
      about={item.description || localityName(item.locality)}
      status={LISTING_STATUS[item.status] ?? type.closed}
      isLive={isActive}
      postedAt={item.createdAt}
      page={`/listings/${item.id}`}
      track={trackPath('listing', item.id)}
      toggle={
        ['active', 'closed'].includes(item.status) && {
          status: isActive ? 'closed' : 'active',
          label: isActive
            ? t('common.markAsClosed', { closed: type.closed.toLowerCase() })
            : t('common.showItAgain'),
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
      kind={kind.key}
      id={item.id}
      title={item.title ?? item.name}
      imageUrl={item.imageUrl}
      status={isLive ? t('common.active') : isOver ? t('common.ended') : STATUS[item.status]}
      isLive={isLive}
      postedAt={item.createdAt}
      page={`${kind.page}/${item.id}`}
      track={trackPath(kind.key, item.id)}
      {...rest}
    />
  );
}

export const PlaceRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.place}
    icon="storefront"
    about={joinParts(fromServer(item.category ?? item.trade), item.address ?? localityName(item.locality))}
  />
);

export const EventRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.event}
    icon="celebration"
    price={item.price === 0 ? t('common.free') : item.price && formatPrice(item.price)}
    about={joinParts(formatDay(item.startsAt), item.venue, localityName(item.locality))}
  />
);

/** A job, with who applied. One that is closed or past its last day is not active any more. */
export function JobRow({ item }) {
  const isLive = item.status === 'approved';
  const ended = item.closedAs === 'filled' ? t('jobs.filled') : t('jobs.closed');
  return (
    <ReviewedRow
      item={item}
      kind={KINDS.job}
      icon="work"
      price={salaryOf(item).join('–')}
      about={joinParts(
        item.company,
        localityName(item.locality),
        isLive && counted(item.applicationCount, 'application', 'applications'),
      )}
      tools={isLive && ((onDone) => <JobActions job={item} onDone={onDone} size="lg" />)}
      {...(isLive && !item.isOpen && { status: ended, isLive: false })}
    />
  );
}

export const StallRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.stall}
    icon="ramen_dining"
    about={joinParts(FOOD_CATEGORIES[item.category], item.address, localityName(item.locality))}
  />
);

export const PromotionRow = ({ item }) => (
  <ReviewedRow
    item={item}
    kind={KINDS.promotion}
    icon="campaign"
    price={
      item.offerPrice
        ? formatPrice(item.offerPrice)
        : item.discountPercent && t('common.discountpercentOff', { discountPercent: item.discountPercent })
    }
    about={joinParts(t('common.untilEndsat', { endsAt: formatDay(item.endsAt) }), item.subtitle)}
  />
);
