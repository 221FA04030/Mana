import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Field, Select, TextArea } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker, POSTER_HINT } from '../../components/PhotoPicker.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { todayInTenali, toDateBox } from '../../lib/tenaliTime.js';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, ReviewedForm } from '../review/ReviewedForm.jsx';
import { useSaveReviewed } from '../review/useReviewed.js';
import { afterSaving } from '../submissions/submission.js';

const TONES = { mint: 'Green', blue: 'Blue', coral: 'Pink', amber: 'Yellow' };
const NOTHING = { '': 'Nothing in particular' };

/** The person's own live places and events, which a promotion may open. */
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

const toNumber = (value) => (value ? Number(value) : undefined);

function PromotionForm({ placement, offer, targets }) {
  const navigate = useNavigate();
  const uploads = useAuthOptions()?.uploads;
  const isOffer = placement === 'offer';
  const [target, setTarget] = useState(offer?.target ? `${offer.target.type}:${offer.target.id}` : '');
  const [photos, setPhotos] = useState(offer?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useSaveReviewed(KINDS.promotion, offer);
  const errors = save.error?.fields ?? {};
  const bound = (name) => ({ name, defaultValue: offer?.[name] ?? undefined, error: errors[name] });
  const optional = (label) => (target ? `${label} (optional)` : label);
  const hasTargets = Object.keys(targets.options).length > 0 || targets.more;

  function onSubmit(event) {
    event.preventDefault();
    const raw = Object.fromEntries(new FormData(event.currentTarget));
    delete raw.target;
    const [targetType, targetId] = target.split(':');
    const prices = isOffer && {
      originalPrice: toNumber(raw.originalPrice),
      offerPrice: toNumber(raw.offerPrice),
      discountPercent: toNumber(raw.discountPercent),
      locality: raw.locality || undefined,
    };
    save.mutate(
      {
        ...raw,
        ...prices,
        placement,
        ...(target && { targetType, targetId }),
        photoIds: photos.map((photo) => photo.id),
      },
      {
        onSuccess: ({ data }) => {
          const [to, state] = afterSaving('promotion', data, !offer);
          navigate(to, { replace: true, state });
        },
      },
    );
  }

  return (
    <ReviewedForm save={save} isEditing={Boolean(offer)} isUploading={isUploading} onSubmit={onSubmit}>
      <Field
        label="Title"
        maxLength={80}
        hint={isOffer ? 'For example: 20% off family meals' : 'For example: New silk collection'}
        {...bound('title')}
      />
      <Field
        label="Short description"
        maxLength={140}
        hint="Shown under the title, in lists and at the top of Home"
        {...bound('subtitle')}
      />
      <TextArea label="More details (optional)" maxLength={2000} {...bound('description')} />
      {uploads && (
        <PhotoPicker
          hint={POSTER_HINT}
          purpose="promotion"
          max={1}
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
        />
      )}
      {hasTargets && (
        <Select
          label="Your business or event it is for (optional)"
          name="target"
          options={{ ...NOTHING, ...targets.options }}
          value={target}
          onChange={(event) => setTarget(event.target.value)}
          hint="Its name, address and phone number are then one tap away."
          error={errors.targetId}
        />
      )}
      {targets.more && (
        <Button
          disabled={targets.more.isFetchingNextPage}
          onClick={() => targets.more.fetchNextPage()}
          variant="quiet"
          className="self-start"
        >
          Load more of yours
        </Button>
      )}
      <Field
        label={optional(isOffer ? 'Business name' : 'Business or advertiser name')}
        maxLength={80}
        {...bound('businessName')}
      />
      {isOffer ? (
        <>
          <Field
            label="Original price (₹, optional)"
            type="number"
            inputMode="numeric"
            min={0}
            {...bound('originalPrice')}
          />
          <Field
            label="Price now (₹, optional)"
            type="number"
            inputMode="numeric"
            min={0}
            {...bound('offerPrice')}
          />
          <Field
            label="Discount (%, optional)"
            type="number"
            inputMode="numeric"
            min={1}
            max={100}
            hint="Worked out for you when you give both prices"
            {...bound('discountPercent')}
          />
          <Field label="Code (optional)" maxLength={20} {...bound('code')} />
          <LocalitySelect
            label={optional('Locality')}
            defaultValue={offer?.locality ?? undefined}
            emptyLabel="Choose a locality"
            error={errors.locality}
          />
          <Field label="Address (optional)" maxLength={120} {...bound('address')} />
        </>
      ) : (
        <>
          <Field
            label="Web address (optional)"
            type="url"
            inputMode="url"
            maxLength={500}
            hint="Where the button leads. For example: https://example.com"
            {...bound('link')}
          />
          <Field
            label="Button text (optional)"
            maxLength={24}
            hint="For example: Shop now"
            {...bound('ctaText')}
          />
        </>
      )}
      <Field
        label={isOffer ? optional('Phone number') : 'Phone number (optional)'}
        type="tel"
        maxLength={20}
        hint="Everyone can see and call this number"
        {...bound('phone')}
      />
      <Field
        label={isOffer ? 'Valid from' : 'First day'}
        type="date"
        {...bound('startsAt')}
        defaultValue={toDateBox(offer?.startsAt) ?? todayInTenali()}
      />
      <Field
        label={isOffer ? 'Last day it is valid' : 'Last day'}
        type="date"
        hint="Up to 90 days"
        {...bound('endsAt')}
        defaultValue={toDateBox(offer?.endsAt)}
      />
      {!isOffer && <Select label="Card colour" name="tone" options={TONES} defaultValue={offer?.tone} />}
    </ReviewedForm>
  );
}

/** The form, once it is known what the person could link it to. */
function WithTargets({ placement, offer }) {
  const targets = useTargets();
  if (targets.isPending) return <Skeleton className="h-40" />;
  if (targets.failed) {
    const { error, refetch } = targets.failed;
    return <LoadError title="Your places didn't load" error={error} onRetry={refetch} />;
  }
  return <PromotionForm placement={placement} offer={offer} targets={targets} />;
}

export const NewOfferPage = () => (
  <SignedIn title="Publish an offer" icon="sell" reason="Sign in to publish an offer.">
    {() => <WithTargets placement="offer" />}
  </SignedIn>
);

export const NewAdPage = () => (
  <SignedIn title="Create an advertisement" icon="campaign" reason="Sign in to create an advertisement.">
    {() => <WithTargets placement="banner" />}
  </SignedIn>
);

export const EditOfferPage = () => (
  <EditReviewed kind={KINDS.promotion} icon="campaign">
    {(offer) => <WithTargets key={offer.id} placement={offer.placement} offer={offer} />}
  </EditReviewed>
);
