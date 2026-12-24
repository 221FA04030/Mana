import { AskLabel } from '../../components/AskLabel.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { posterHint } from '../../components/PhotoPicker.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { fromTimeBox, toTimeBox } from '../../lib/tenaliTime.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, EVENT_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';
import { t } from '../../i18n/t.js';

function toBody(form, photos) {
  const raw = Object.fromEntries(new FormData(form));
  return {
    ...raw,
    startsAt: fromTimeBox(raw.startsAt),
    endsAt: fromTimeBox(raw.endsAt),
    category: raw.category || undefined,
    price: raw.price === '' ? undefined : Number(raw.price),
    photoIds: photos.map((photo) => photo.id),
  };
}

function stepsOf(event) {
  const bound = (errors, name) => ({
    name,
    defaultValue: event?.[name] ?? undefined,
    error: errors[name],
  });
  return [
    {
      label: t('events.eventDetails'),
      next: t('events.nextDateAndVenue'),
      fields: ['name', 'category', 'organizer', 'description'],
      draw: ({ errors }) => (
        <StepCard icon="celebration" title={t('events.eventDetails')}>
          <Field
            label={<AskLabel>{t('events.eventName')}</AskLabel>}
            maxLength={100}
            {...bound(errors, 'name')}
          />
          <Select
            label={<AskLabel>{t('common.kindOfEventOptional')}</AskLabel>}
            mark="category"
            options={{ '': t('common.choose'), ...EVENT_CATEGORIES }}
            {...bound(errors, 'category')}
            defaultValue={event?.category ?? ''}
          />
          <Field
            label={<AskLabel>{t('common.organizerOptional')}</AskLabel>}
            mark="group"
            maxLength={80}
            hint={t('events.forExampleTownYouthClub')}
            {...bound(errors, 'organizer')}
          />
          <CountedText
            label={<AskLabel>{t('common.aboutOptional')}</AskLabel>}
            name="description"
            maxLength={2000}
            defaultValue={event?.description ?? undefined}
            error={errors.description}
          />
        </StepCard>
      ),
    },
    {
      label: t('events.dateAndVenue'),
      next: t('events.nextEntry'),
      fields: ['startsAt', 'endsAt', 'venue', 'locality'],
      draw: ({ errors }) => (
        <StepCard icon="calendar_month" title={t('events.dateAndVenue')}>
          <Field
            label={<AskLabel>{t('common.starts')}</AskLabel>}
            type="datetime-local"
            {...bound(errors, 'startsAt')}
            defaultValue={toTimeBox(event?.startsAt)}
          />
          <Field
            label={<AskLabel>{t('common.ends')}</AskLabel>}
            type="datetime-local"
            {...bound(errors, 'endsAt')}
            defaultValue={toTimeBox(event?.endsAt)}
          />
          <Field
            label={<AskLabel>{t('common.venue')}</AskLabel>}
            mark="location_on"
            maxLength={120}
            hint={t('events.forExampleKavirajaPark')}
            {...bound(errors, 'venue')}
          />
          <LocalitySelect
            label={<AskLabel>{t('common.locality')}</AskLabel>}
            mark="location_on"
            defaultValue={event?.locality}
            emptyLabel={t('common.chooseALocality')}
            error={errors.locality}
          />
        </StepCard>
      ),
    },
    {
      label: t('common.entry'),
      next: t('common.nextPhotos'),
      fields: ['price', 'registrationUrl'],
      draw: ({ errors }) => (
        <StepCard icon="confirmation_number" title={t('common.entry')}>
          <Field
            label={<AskLabel>{t('common.entryFeeOptional')}</AskLabel>}
            mark="currency_rupee"
            type="number"
            inputMode="numeric"
            min={0}
            hint={t('events.n0MeansFreeLeaveIt')}
            {...bound(errors, 'price')}
          />
          <Field
            label={<AskLabel>{t('common.registrationPageOptional')}</AskLabel>}
            type="url"
            inputMode="url"
            maxLength={500}
            hint={t('events.forExampleHttpsFormsGle')}
            {...bound(errors, 'registrationUrl')}
          />
        </StepCard>
      ),
    },
    {
      label: t('common.photosAndContact'),
      fields: ['photoIds', 'phone'],
      draw: (shared) => (
        <PhotosStep
          {...shared}
          purpose="event"
          title={t('events.eventPhotos')}
          hint={posterHint()}
          phone={event?.phone}
          phoneLabel={t('common.phoneNumberOptional')}
        />
      ),
    },
  ];
}

const EventForm = ({ event }) => (
  <ReviewedForm
    kind={KINDS.event}
    item={event}
    toBody={toBody}
    check={checkBy(EVENT_RULES)}
    steps={stepsOf(event)}
    title={t('events.addAnEvent')}
    about={t('events.invitePeopleInTenali')}
    art={<HeadPhoto name="kuchipudi" />}
  />
);

export const NewEventPage = () => (
  <SignedIn title={t('events.addAnEvent')} icon="celebration" reason={t('events.signInToAddYour')} hasOwnTop>
    {() => <EventForm />}
  </SignedIn>
);

export const EditEventPage = () => (
  <EditReviewed kind={KINDS.event} icon="celebration">
    {(event) => <EventForm key={event.id} event={event} />}
  </EditReviewed>
);
