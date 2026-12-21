import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Field } from '../../components/Field.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { Select } from '../../components/Select.jsx';
import { LoadError, pillButton, StateCard } from '../../components/StateCard.jsx';
import { todayInTenali, toDateBox } from '../../lib/tenaliTime.js';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, ReviewedForm } from '../review/ReviewedForm.jsx';
import { useSaveReviewed } from '../review/useReviewed.js';

const PLACEMENTS = { offer: 'An offer in the Offers list', banner: 'A banner at the top of Home' };
const TONES = { mint: 'Green', blue: 'Blue', coral: 'Pink', amber: 'Yellow' };

/** The person's own live places and events: the only things they can promote. */
function useTargets() {
  const places = usePages(['places', 'mine'], '/places/mine');
  const events = usePages(['events', 'mine'], '/events/mine');
  const isLive = (item) => item.status === 'approved';
  const isAhead = (event) => new Date(event.endsAt) > new Date();
  return {
    isPending: places.isPending || events.isPending,
    failed: [places, events].find((list) => list.isError),
    more: [places, events].find((list) => list.hasNextPage),
    options: Object.fromEntries([
      ...places.items.filter(isLive).map(({ id, name }) => [`place:${id}`, name]),
      ...events.items
        .filter(isLive)
        .filter(isAhead)
        .map(({ id, name }) => [`event:${id}`, `Event: ${name}`]),
    ]),
  };
}

function OfferForm({ offer, targets }) {
  const navigate = useNavigate();
  const uploads = useAuthOptions()?.uploads;
  const [placement, setPlacement] = useState(offer?.placement ?? 'offer');
  const [photos, setPhotos] = useState(offer?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useSaveReviewed(KINDS.promotion, offer);
  const errors = save.error?.fields ?? {};
  const bound = (name) => ({ name, defaultValue: offer?.[name] ?? undefined, error: errors[name] });

  function onSubmit(event) {
    event.preventDefault();
    const { target, ...raw } = Object.fromEntries(new FormData(event.currentTarget));
    const [targetType, targetId] = target.split(':');
    save.mutate(
      { ...raw, targetType, targetId, photoIds: photos.map((photo) => photo.id) },
      { onSuccess: ({ data }) => navigate(`/offers/${data.id}`, { replace: true }) },
    );
  }

  return (
    <ReviewedForm save={save} isEditing={Boolean(offer)} isUploading={isUploading} onSubmit={onSubmit}>
      <Select
        label="Where it shows"
        name="placement"
        options={PLACEMENTS}
        value={placement}
        onChange={(event) => setPlacement(event.target.value)}
        hint='Both are labelled "Sponsored".'
      />
      <Select
        label="What it is for"
        name="target"
        options={targets.options}
        defaultValue={offer?.target ? `${offer.target.type}:${offer.target.id}` : undefined}
        error={errors.targetId}
      />
      {targets.more && (
        <button
          type="button"
          disabled={targets.more.isFetchingNextPage}
          onClick={() => targets.more.fetchNextPage()}
          className={`${quietButton} self-start`}
        >
          Load more of yours
        </button>
      )}
      <Field label="Title" maxLength={80} hint="For example: 20% off family meals" {...bound('title')} />
      <Field
        label="Details"
        maxLength={140}
        hint="For example: Weekdays until 3 PM, dine-in only"
        {...bound('subtitle')}
      />
      {placement === 'offer' ? (
        <Field label="Code (optional)" maxLength={20} {...bound('code')} />
      ) : (
        <Select label="Colour" name="tone" options={TONES} defaultValue={offer?.tone} />
      )}
      <Field
        label="First day"
        type="date"
        {...bound('startsAt')}
        defaultValue={toDateBox(offer?.startsAt) ?? todayInTenali()}
      />
      <Field
        label="Last day"
        type="date"
        hint="Up to 90 days"
        {...bound('endsAt')}
        defaultValue={toDateBox(offer?.endsAt)}
      />
      {uploads && (
        <PhotoPicker purpose="promotion" max={1} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
    </ReviewedForm>
  );
}

/** The form, once there is something to promote. */
function WithTargets({ offer }) {
  const targets = useTargets();
  if (targets.isPending) {
    return (
      <div
        role="status"
        aria-label="Loading"
        className="h-40 rounded-2xl bg-tile-gray motion-safe:animate-pulse"
      />
    );
  }
  if (targets.failed) {
    const { error, refetch } = targets.failed;
    return <LoadError title="Your places didn't load" error={error} onRetry={refetch} />;
  }
  if (!Object.keys(targets.options).length && !targets.more) {
    return (
      <StateCard
        icon="campaign"
        title="Add your business or event first"
        action={
          <span className="flex flex-wrap justify-center gap-2">
            <Link to="/places/new" className={pillButton}>
              Add your business
            </Link>
            <Link to="/events/new" className={quietButton}>
              Add an event
            </Link>
          </span>
        }
      >
        A promotion opens one of your own places or events. You can create one as soon as it is approved.
      </StateCard>
    );
  }
  return <OfferForm offer={offer} targets={targets} />;
}

export const NewOfferPage = () => (
  <SignedIn title="Promote your business" icon="campaign" reason="Sign in to add an offer or a banner.">
    {() => <WithTargets />}
  </SignedIn>
);

export const EditOfferPage = () => (
  <EditReviewed kind={KINDS.promotion} icon="campaign">
    {(offer) => <WithTargets key={offer.id} offer={offer} />}
  </EditReviewed>
);
