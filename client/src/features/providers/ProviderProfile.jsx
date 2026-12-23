import { useState } from 'react';
import { BackButton } from '../../components/BackButton.jsx';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Description, Page, Part } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { SampleNotice } from '../../components/SampleNotice.jsx';
import { SaveButton } from '../../components/SaveButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { RatingCount } from '../../components/Stars.jsx';
import { floatingButtonClass } from '../../components/surfaces.js';
import { PLACE_TYPES } from '../../config/placeTypes.js';
import { formatPhone } from '../../lib/format.js';
import { PlaceCard } from '../places/PlaceCard.jsx';
import { isLive, KINDS, STATUS } from '../review/kinds.js';
import { OwnerTools } from '../review/ReviewTools.jsx';
import { ProviderAdminTools } from './ProviderAdminTools.jsx';
import { ProviderBackdrop } from './ProviderBackdrop.jsx';
import { ProviderLikeButton } from './ProviderLikeButton.jsx';
import { ProviderReviews } from './ProviderReviews.jsx';
import { tradeIcon } from './useProvider.js';

/** The page's frame: the leaves behind it, the way back and `actions` over them, then one column. */
const Frame = ({ actions, children }) => (
  <Page>
    <ProviderBackdrop />
    <div className="pt-[env(safe-area-inset-top)]">
      <div className="-mx-1 flex items-start justify-between pt-6">
        <BackButton isFloating />
        <span className="flex gap-3">{actions}</span>
      </div>
      <div className="mx-auto -mt-2.5 flex w-full max-w-reading flex-col gap-4">{children}</div>
    </div>
  </Page>
);

/** Saving and reporting, behind the three dots. Nothing to do there on one's own profile. */
function MoreButton({ provider }) {
  const [isOpen, setOpen] = useState(false);
  if (provider.isMine || !isLive(provider)) return null;
  return (
    <>
      <button
        type="button"
        aria-label="More"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={floatingButtonClass}
      >
        <Icon name="more_vert" size={22} />
      </button>
      {isOpen && (
        <Dialog title={provider.name} onClose={() => setOpen(false)} isSheet>
          <div className="flex flex-wrap items-start gap-2">
            <SaveButton kind="place" item={provider} isBookmark />
            <ReportButton kind="place" targetId={provider.id} />
          </div>
        </Dialog>
      )}
    </>
  );
}

const Portrait = ({ provider }) => (
  <div className="relative mx-auto">
    <Photo
      src={provider.photos[0]?.url}
      alt={provider.name}
      icon="person_fill"
      iconSize={72}
      tile="green"
      isMain
      className="h-40 w-40 rounded-portrait border-4 border-surface shadow-float"
    />
    {provider.isVerified && (
      <span
        role="img"
        aria-label="Checked by ManaTenali"
        title="Checked by ManaTenali"
        className="absolute right-3 bottom-3 inline-flex h-7 w-7 items-center justify-center rounded-full bg-surface text-brand-green"
      >
        <Icon name="verified_fill" size={24} />
      </span>
    )}
  </div>
);

const Pill = ({ tone = 'bg-surface-soft', children }) => (
  <li
    className={`inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border px-3 text-small ${tone}`}
  >
    {children}
  </li>
);

function Badges({ provider }) {
  const { review, rating, ratingCount, experienceYears, isTopRated, isMine } = provider;
  return (
    <ul aria-label="At a glance" className="flex flex-wrap justify-center gap-2">
      {review && (
        <Pill tone="bg-tile-green">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${review.status === 'approved' ? 'bg-brand-green' : 'bg-warning'}`}
          />
          <span className="font-bold text-brand-green-dark">
            {review.canReview && 'Admin: '}
            {STATUS[review.status]}
          </span>
        </Pill>
      )}
      <Pill>
        {rating ? (
          <RatingCount rating={rating} count={ratingCount} isLong />
        ) : (
          <span className="text-ink-muted">No reviews yet</span>
        )}
      </Pill>
      <Pill>
        <ProviderLikeButton provider={provider} isLong isReadOnly={isMine || !isLive(provider)} />
      </Pill>
      {experienceYears > 0 && (
        <Pill>
          <Icon name="work" size={18} className="text-brand-green" />
          {experienceYears}+ {experienceYears === 1 ? 'year' : 'years'} experience
        </Pill>
      )}
      {isTopRated && (
        <li className="inline-flex items-center">
          <Badge tone="amber">Top rated</Badge>
        </li>
      )}
    </ul>
  );
}

const directionsTo = (parts) =>
  `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent([...parts, 'Tenali, Andhra Pradesh'].join(', '))}`;

/** Hours, place and phone. What the provider did not give is left out. */
function ContactCard({ provider }) {
  const { name, hours, address, locality, phone } = provider;
  const rows = [
    { icon: 'schedule', label: 'Working Hours', value: hours },
    {
      icon: 'location_on',
      label: 'Location',
      value: [address, locality].filter(Boolean).join(', '),
      action: address && (
        <Button
          href={directionsTo([name, address, locality])}
          target="_blank"
          rel="noreferrer"
          variant="soft"
          size="sm"
        >
          Directions
        </Button>
      ),
    },
    { icon: 'call', label: 'Phone', value: phone && formatPhone(phone) },
  ].filter(({ value }) => value);
  return (
    <dl className="flex flex-col rounded-panel border border-border bg-surface px-4 py-2 shadow-card">
      {rows.map(({ icon, label, value, action }) => (
        <div key={label} className="group flex items-center gap-3.5">
          <span
            aria-hidden="true"
            className="inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green"
          >
            <Icon name={icon} size={22} />
          </span>
          <div className="flex min-h-16 min-w-0 flex-1 items-center justify-between gap-2 border-b border-border py-2 group-last:border-b-0">
            <div className="min-w-0">
              <dt className="text-small text-ink-muted">{label}</dt>
              <dd className="text-reading leading-snug font-bold break-words">{value}</dd>
            </div>
            {action}
          </div>
        </div>
      ))}
    </dl>
  );
}

/** A service provider's page, drawn from Docs/service_refrence_image.png. Everything on it comes from the API. */
export function ProviderProfile({ provider }) {
  const { id, name, category, photos, phone, description, review } = provider;
  const type = PLACE_TYPES.service;
  return (
    <Frame
      actions={
        <>
          <ShareButton title={name} path={`/places/${id}`} isFloating />
          <MoreButton provider={provider} />
        </>
      }
    >
      <Portrait provider={provider} />
      <div className="-mt-1 flex flex-col items-center gap-2 text-center">
        <PageHeading size="lg">{name}</PageHeading>
        <p className="inline-flex items-center gap-2 rounded-full bg-tile-green px-4 py-1.5 text-reading font-bold text-brand-green-dark">
          <Icon name={tradeIcon(category)} size={18} className="text-brand-green" />
          {category}
        </p>
      </div>
      <Badges provider={provider} />
      <SampleNotice />
      {review && provider.isMine && <OwnerTools item={provider} kind={KINDS.place} />}
      {review?.canReview && <ProviderAdminTools key={review.version} provider={provider} />}
      <ContactCard provider={provider} />
      {phone && (
        <Button href={`tel:${phone}`} size="call">
          <Icon name="call" size={22} />
          Call Now
        </Button>
      )}
      {isLive(provider) && <ProviderReviews provider={provider} />}
      {description && (
        <Part title="About">
          <Description>{description}</Description>
        </Part>
      )}
      {photos.length > 1 && (
        <Part title="Photos">
          <Gallery photos={photos} name={name} type={type} />
        </Part>
      )}
      <PickRail
        title={`More ${type.noun}`}
        icon="grid_view"
        queryKey={['places']}
        path="/places"
        query={{ type: 'service' }}
        keep={(item) => item.id !== id}
      >
        {(item) => <PlaceCard item={item} />}
      </PickRail>
    </Frame>
  );
}

/** The same page while it loads, when it is already known to be a provider's. */
export const ProviderSkeleton = () => (
  <Frame>
    <div className="mx-auto w-40">
      <Skeleton className="h-40" />
    </div>
    <Skeleton className="h-20" />
    <Skeleton className="h-48" />
  </Frame>
);
