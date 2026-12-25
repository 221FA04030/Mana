import { useState } from 'react';
import { AskLabel } from '../../components/AskLabel.jsx';
import { Button } from '../../components/Button.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { FeatureHead, HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { posterHint } from '../../components/PhotoPicker.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { todayInTenali, toDateBox } from '../../lib/tenaliTime.js';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, PROMOTION_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';
import { t, words } from '../../i18n/t.js';

const TONES = words({
  mint: 'common.green',
  blue: 'common.blue',
  coral: 'common.pink',
  amber: 'common.yellow',
});
const NOTHING = {
  get ''() {
    return t('common.nothingInParticular');
  },
};

/** The person's own live places, stalls and events, which a promotion may open. */
function useTargets() {
  const places = usePages(['places', 'mine'], '/places/mine');
  const stalls = usePages(['stalls', 'mine'], '/street-food/mine');
  const events = usePages(['events', 'mine'], '/events/mine');
  const lists = [places, stalls, events];
  const isLive = (item) => item.status === 'approved';
  const isAhead = (event) => new Date(event.endsAt) > new Date();
  return {
    isPending: lists.some((list) => list.isPending),
    failed: lists.find((list) => list.isError),
    more: lists.find((list) => list.hasNextPage),
    options: Object.fromEntries([
      ...places.items.filter(isLive).map(({ id, name }) => [`place:${id}`, name]),
      ...stalls.items.filter(isLive).map(({ id, name }) => [`stall:${id}`, name]),
      ...events.items
        .filter(isLive)
        .filter(isAhead)
        .map(({ id, name }) => [`event:${id}`, t('offers.eventName', { name })]),
    ]),
  };
}

const toNumber = (value) => (value ? Number(value) : undefined);

const PLACEMENTS = {
  offer: {
    get title() {
      return t('offers.publishAnOffer');
    },
    get about() {
      return t('offers.tellTheTownAboutA');
    },
    photo: 'bose-road',
  },
  banner: {
    get title() {
      return t('offers.createAnAdvertisement');
    },
    get about() {
      return t('offers.promoteALocalBusiness');
    },
    photo: 'market',
  },
};

function PromotionForm({ placement, offer, targets }) {
  const isOffer = placement === 'offer';
  const [target, setTarget] = useState(offer?.target ? `${offer.target.type}:${offer.target.id}` : '');
  const { title, about, photo } = PLACEMENTS[placement];
  const bound = (errors, name) => ({
    name,
    defaultValue: offer?.[name] ?? undefined,
    error: errors[name],
  });
  const optional = (label) => (target ? t('offers.labelOptional', { label }) : label);
  const hasTargets = Object.keys(targets.options).length > 0 || targets.more;

  function toBody(form, photos) {
    const raw = Object.fromEntries(new FormData(form));
    delete raw.target;
    const [targetType, targetId] = target.split(':');
    const prices = isOffer && {
      originalPrice: toNumber(raw.originalPrice),
      offerPrice: toNumber(raw.offerPrice),
      discountPercent: toNumber(raw.discountPercent),
      locality: raw.locality || undefined,
    };
    return {
      ...raw,
      ...prices,
      placement,
      ...(target && { targetType, targetId }),
      photoIds: photos.map((one) => one.id),
    };
  }

  const steps = [
    {
      label: isOffer ? t('offers.offerDetails') : t('offers.adDetails'),
      next: isOffer ? t('offers.nextPriceAndDates') : t('offers.nextDates'),
      fields: ['title', 'subtitle', 'description', 'tone'],
      draw: ({ errors }) => (
        <StepCard
          icon={isOffer ? 'sell' : 'campaign'}
          title={isOffer ? t('offers.offerDetails') : t('offers.adDetails')}
        >
          <Field
            label={<AskLabel>{t('common.title')}</AskLabel>}
            maxLength={80}
            hint={isOffer ? t('offers.forExample20OffFamily') : t('offers.forExampleNewSilkCollection')}
            {...bound(errors, 'title')}
          />
          <Field
            label={<AskLabel>{t('common.shortDescription')}</AskLabel>}
            maxLength={140}
            hint={t('offers.shownUnderTheTitleIn')}
            {...bound(errors, 'subtitle')}
          />
          <CountedText
            label={<AskLabel>{t('common.moreDetailsOptional')}</AskLabel>}
            maxLength={2000}
            {...bound(errors, 'description')}
          />
          {!isOffer && (
            <Select label={t('offers.cardColour')} name="tone" options={TONES} defaultValue={offer?.tone} />
          )}
        </StepCard>
      ),
    },
    {
      label: isOffer ? t('offers.priceAndDates') : t('offers.dates'),
      next: t('offers.nextBusiness'),
      fields: ['originalPrice', 'offerPrice', 'discountPercent', 'code', 'startsAt', 'endsAt'],
      draw: ({ errors }) => (
        <>
          {isOffer && (
            <StepCard icon="percent" title={t('offers.priceAndDiscount')}>
              <Field
                label={<AskLabel>{t('common.originalPriceOptional')}</AskLabel>}
                mark="currency_rupee"
                type="number"
                inputMode="numeric"
                min={0}
                {...bound(errors, 'originalPrice')}
              />
              <Field
                label={<AskLabel>{t('common.priceNowOptional')}</AskLabel>}
                mark="currency_rupee"
                type="number"
                inputMode="numeric"
                min={0}
                {...bound(errors, 'offerPrice')}
              />
              <Field
                label={<AskLabel>{t('common.discountOptional')}</AskLabel>}
                mark="percent"
                type="number"
                inputMode="numeric"
                min={1}
                max={100}
                hint={t('offers.workedOutForYouWhen')}
                {...bound(errors, 'discountPercent')}
              />
              <Field
                label={<AskLabel>{t('common.codeOptional')}</AskLabel>}
                mark="confirmation_number"
                maxLength={20}
                {...bound(errors, 'code')}
              />
            </StepCard>
          )}
          <StepCard icon="calendar_month" title={isOffer ? t('offers.validDates') : t('offers.dates')}>
            <Field
              label={<AskLabel>{isOffer ? t('offers.validFrom') : t('common.firstDay')}</AskLabel>}
              type="date"
              {...bound(errors, 'startsAt')}
              defaultValue={toDateBox(offer?.startsAt) ?? todayInTenali()}
            />
            <Field
              label={<AskLabel>{isOffer ? t('offers.lastDayItIsValid') : t('common.lastDay')}</AskLabel>}
              type="date"
              hint={t('common.upTo90Days')}
              {...bound(errors, 'endsAt')}
              defaultValue={toDateBox(offer?.endsAt)}
            />
          </StepCard>
        </>
      ),
    },
    {
      label: t('offers.business'),
      next: t('offers.nextPoster'),
      fields: ['targetId', 'targetType', 'businessName', 'locality', 'address', 'link', 'ctaText'],
      draw: ({ errors }) => (
        <StepCard icon="storefront" title={t('offers.business')}>
          {hasTargets && (
            <Select
              label={<AskLabel>{t('offers.yourBusinessOrEventIt')}</AskLabel>}
              mark="storefront"
              name="target"
              options={{ ...NOTHING, ...targets.options }}
              value={target}
              onChange={(event) => setTarget(event.target.value)}
              hint={t('offers.itsNameAddressAndPhone')}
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
              {t('offers.loadMoreOfYours')}
            </Button>
          )}
          <Field
            label={
              <AskLabel>
                {optional(isOffer ? t('offers.businessName') : t('offers.businessOrAdvertiserName'))}
              </AskLabel>
            }
            mark="storefront"
            maxLength={80}
            {...bound(errors, 'businessName')}
          />
          {isOffer ? (
            <>
              <LocalitySelect
                label={<AskLabel>{optional(t('common.locality'))}</AskLabel>}
                mark="location_on"
                defaultValue={offer?.locality ?? undefined}
                emptyLabel={t('common.chooseALocality')}
                error={errors.locality}
              />
              <Field
                label={<AskLabel>{t('common.addressOptional')}</AskLabel>}
                mark="location_on"
                maxLength={120}
                {...bound(errors, 'address')}
              />
            </>
          ) : (
            <>
              <Field
                label={<AskLabel>{t('common.webAddressOptional')}</AskLabel>}
                type="url"
                inputMode="url"
                maxLength={500}
                hint={t('offers.whereTheButtonLeadsWithout')}
                {...bound(errors, 'link')}
              />
              <Field
                label={<AskLabel>{t('common.buttonTextOptional')}</AskLabel>}
                maxLength={24}
                hint={t('offers.forExampleShopNow')}
                {...bound(errors, 'ctaText')}
              />
            </>
          )}
        </StepCard>
      ),
    },
    {
      label: t('offers.posterAndContact'),
      fields: ['photoIds', 'phone'],
      draw: (shared) => (
        <PhotosStep
          {...shared}
          purpose="promotion"
          title={t('offers.poster')}
          hint={posterHint()}
          max={1}
          phone={offer?.phone}
          phoneLabel={isOffer ? optional(t('common.phoneNumber')) : t('common.phoneNumberOptional')}
        />
      ),
    },
  ];

  return (
    <ReviewedForm
      kind={KINDS.promotion}
      item={offer}
      toBody={toBody}
      check={checkBy(PROMOTION_RULES, { placement, target })}
      steps={steps}
      title={title}
      about={about}
      art={<HeadPhoto name={photo} />}
    />
  );
}

/** The form, once it is known what the person could link it to. */
function WithTargets({ placement, offer }) {
  const targets = useTargets();
  const head = !offer && <FeatureHead {...PLACEMENTS[placement]} />;
  if (targets.isPending)
    return (
      <>
        {head}
        <Skeleton className="h-40" />
      </>
    );
  if (targets.failed) {
    const { error, refetch } = targets.failed;
    return (
      <>
        {head}
        <LoadError title={t('offers.yourPlacesDidntLoad')} error={error} onRetry={refetch} />
      </>
    );
  }
  return <PromotionForm placement={placement} offer={offer} targets={targets} />;
}

export const NewOfferPage = () => (
  <SignedIn title={t('offers.publishAnOffer')} icon="sell" reason={t('offers.signInToPublishAn')} hasOwnTop>
    {() => <WithTargets placement="offer" />}
  </SignedIn>
);

export const NewAdPage = () => (
  <SignedIn
    title={t('offers.createAnAdvertisement')}
    icon="campaign"
    reason={t('offers.signInToCreateAn')}
    hasOwnTop
  >
    {() => <WithTargets placement="banner" />}
  </SignedIn>
);

export const EditOfferPage = () => (
  <EditReviewed kind={KINDS.promotion} icon="campaign">
    {(offer) => <WithTargets key={offer.id} placement={offer.placement} offer={offer} />}
  </EditReviewed>
);
