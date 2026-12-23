import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AskLabel } from '../../components/AskLabel.jsx';
import { Field, Select } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker, POSTER_HINT } from '../../components/PhotoPicker.jsx';
import { EVENT_CATEGORIES } from '../../config/events.js';
import { fromTimeBox, toTimeBox } from '../../lib/tenaliTime.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { CountedText, StepCard } from '../listings/StepParts.jsx';
import { KINDS } from '../review/kinds.js';
import { EditReviewed, ReviewedForm } from '../review/ReviewedForm.jsx';
import { useSaveReviewed } from '../review/useReviewed.js';
import { afterSaving } from '../submissions/submission.js';

function EventForm({ event }) {
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(event?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const save = useSaveReviewed(KINDS.event, event);
  const errors = save.error?.fields ?? {};
  const bound = (name) => ({ name, defaultValue: event?.[name] ?? undefined, error: errors[name] });

  function onSubmit(submitted) {
    submitted.preventDefault();
    const raw = Object.fromEntries(new FormData(submitted.currentTarget));
    const body = {
      ...raw,
      startsAt: fromTimeBox(raw.startsAt),
      endsAt: fromTimeBox(raw.endsAt),
      category: raw.category || undefined,
      price: raw.price === '' ? undefined : Number(raw.price),
      photoIds: photos.map((photo) => photo.id),
    };
    save.mutate(body, {
      onSuccess: ({ data }) => {
        const [to, state] = afterSaving('event', data, !event);
        navigate(to, { replace: true, state });
      },
    });
  }

  return (
    <ReviewedForm save={save} isEditing={Boolean(event)} isUploading={isUploading} onSubmit={onSubmit}>
      <StepCard icon="celebration" title="Event Details">
        <Field label={<AskLabel>Event name</AskLabel>} maxLength={100} {...bound('name')} />
        <Select
          label={<AskLabel>Kind of event (optional)</AskLabel>}
          mark="category"
          options={{ '': 'Choose', ...EVENT_CATEGORIES }}
          {...bound('category')}
          defaultValue={event?.category ?? ''}
        />
        <Field
          label={<AskLabel>Organizer (optional)</AskLabel>}
          mark="group"
          maxLength={80}
          hint="For example: Town youth club"
          {...bound('organizer')}
        />
        <CountedText
          label={<AskLabel>About (optional)</AskLabel>}
          name="description"
          maxLength={2000}
          defaultValue={event?.description ?? undefined}
          error={errors.description}
        />
      </StepCard>
      <StepCard icon="calendar_month" title="Date & Venue">
        <Field
          label={<AskLabel>Starts</AskLabel>}
          type="datetime-local"
          {...bound('startsAt')}
          defaultValue={toTimeBox(event?.startsAt)}
        />
        <Field
          label={<AskLabel>Ends</AskLabel>}
          type="datetime-local"
          {...bound('endsAt')}
          defaultValue={toTimeBox(event?.endsAt)}
        />
        <Field
          label={<AskLabel>Venue</AskLabel>}
          mark="location_on"
          maxLength={120}
          hint="For example: Kaviraja Park"
          {...bound('venue')}
        />
        <LocalitySelect
          label={<AskLabel>Locality</AskLabel>}
          mark="location_on"
          defaultValue={event?.locality}
          emptyLabel="Choose a locality"
          error={errors.locality}
        />
      </StepCard>
      <StepCard icon="confirmation_number" title="Entry & Contact">
        <Field
          label={<AskLabel>Entry fee (₹, optional)</AskLabel>}
          mark="currency_rupee"
          type="number"
          inputMode="numeric"
          min={0}
          hint="0 means free. Leave it empty if it isn't decided."
          {...bound('price')}
        />
        <Field
          label={<AskLabel>Registration page (optional)</AskLabel>}
          type="url"
          inputMode="url"
          maxLength={500}
          hint="For example: https://forms.gle/…"
          {...bound('registrationUrl')}
        />
        <Field
          label={<AskLabel>Phone number (optional)</AskLabel>}
          mark="call"
          type="tel"
          maxLength={20}
          hint="Everyone can see and call this number"
          {...bound('phone')}
        />
      </StepCard>
      {options?.uploads && (
        <StepCard icon="photo_camera" title="Event Photos">
          <PhotoPicker
            galleryTitle="Event photos"
            hint={POSTER_HINT}
            purpose="event"
            max={8}
            photos={photos}
            onChange={setPhotos}
            onBusy={setUploading}
          />
        </StepCard>
      )}
    </ReviewedForm>
  );
}

export const NewEventPage = () => (
  <SignedIn
    title="Add an event"
    icon="celebration"
    reason="Sign in to add your event."
    about="Invite people in Tenali"
    photo="kuchipudi"
  >
    {() => <EventForm />}
  </SignedIn>
);

export const EditEventPage = () => (
  <EditReviewed kind={KINDS.event} icon="celebration">
    {(event) => <EventForm key={event.id} event={event} />}
  </EditReviewed>
);
