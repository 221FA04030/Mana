import { AskLabel } from '../../components/AskLabel.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { HeadPhoto } from '../../components/FeatureHead.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { POSTER_HINT } from '../../components/PhotoPicker.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { fromTimeBox, toTimeBox } from '../../lib/tenaliTime.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { checkBy, EVENT_RULES } from '../review/formRules.js';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, PhotosStep, ReviewedForm } from '../review/ReviewedForm.jsx';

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
      label: 'Event Details',
      next: 'Next: Date & Venue',
      fields: ['name', 'category', 'organizer', 'description'],
      draw: ({ errors }) => (
        <StepCard icon="celebration" title="Event Details">
          <Field label={<AskLabel>Event name</AskLabel>} maxLength={100} {...bound(errors, 'name')} />
          <Select
            label={<AskLabel>Kind of event (optional)</AskLabel>}
            mark="category"
            options={{ '': 'Choose', ...EVENT_CATEGORIES }}
            {...bound(errors, 'category')}
            defaultValue={event?.category ?? ''}
          />
          <Field
            label={<AskLabel>Organizer (optional)</AskLabel>}
            mark="group"
            maxLength={80}
            hint="For example: Town youth club"
            {...bound(errors, 'organizer')}
          />
          <CountedText
            label={<AskLabel>About (optional)</AskLabel>}
            name="description"
            maxLength={2000}
            defaultValue={event?.description ?? undefined}
            error={errors.description}
          />
        </StepCard>
      ),
    },
    {
      label: 'Date & Venue',
      next: 'Next: Entry',
      fields: ['startsAt', 'endsAt', 'venue', 'locality'],
      draw: ({ errors }) => (
        <StepCard icon="calendar_month" title="Date & Venue">
          <Field
            label={<AskLabel>Starts</AskLabel>}
            type="datetime-local"
            {...bound(errors, 'startsAt')}
            defaultValue={toTimeBox(event?.startsAt)}
          />
          <Field
            label={<AskLabel>Ends</AskLabel>}
            type="datetime-local"
            {...bound(errors, 'endsAt')}
            defaultValue={toTimeBox(event?.endsAt)}
          />
          <Field
            label={<AskLabel>Venue</AskLabel>}
            mark="location_on"
            maxLength={120}
            hint="For example: Kaviraja Park"
            {...bound(errors, 'venue')}
          />
          <LocalitySelect
            label={<AskLabel>Locality</AskLabel>}
            mark="location_on"
            defaultValue={event?.locality}
            emptyLabel="Choose a locality"
            error={errors.locality}
          />
        </StepCard>
      ),
    },
    {
      label: 'Entry',
      next: 'Next: Photos',
      fields: ['price', 'registrationUrl'],
      draw: ({ errors }) => (
        <StepCard icon="confirmation_number" title="Entry">
          <Field
            label={<AskLabel>Entry fee (₹, optional)</AskLabel>}
            mark="currency_rupee"
            type="number"
            inputMode="numeric"
            min={0}
            hint="0 means free. Leave it empty if it isn't decided."
            {...bound(errors, 'price')}
          />
          <Field
            label={<AskLabel>Registration page (optional)</AskLabel>}
            type="url"
            inputMode="url"
            maxLength={500}
            hint="For example: https://forms.gle/…"
            {...bound(errors, 'registrationUrl')}
          />
        </StepCard>
      ),
    },
    {
      label: 'Photos & Contact',
      fields: ['photoIds', 'phone'],
      draw: (shared) => (
        <PhotosStep
          {...shared}
          purpose="event"
          title="Event Photos"
          hint={POSTER_HINT}
          phone={event?.phone}
          phoneLabel="Phone number (optional)"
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
    title="Add an event"
    about="Invite people in Tenali"
    art={<HeadPhoto name="kuchipudi" />}
  />
);

export const NewEventPage = () => (
  <SignedIn title="Add an event" icon="celebration" reason="Sign in to add your event." hasOwnTop>
    {() => <EventForm />}
  </SignedIn>
);

export const EditEventPage = () => (
  <EditReviewed kind={KINDS.event} icon="celebration">
    {(event) => <EventForm key={event.id} event={event} />}
  </EditReviewed>
);
