import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LISTING_TYPES } from '../../config/listingTypes.js';
import { useAuthOptions } from '../auth/useAuth.js';
import { problemsIn, STEPS, stepWith } from './rentalProblems.js';
import {
  BasicDetailsStep,
  RentalConditionsStep,
  VehicleInformationStep,
  VehiclePhotosContactStep,
  VEHICLES,
} from './RentalSteps.jsx';
import { useSaveListing } from './useSaveListing.js';
import { VehicleArt } from './VehicleArt.jsx';

const PARTS = [BasicDetailsStep, VehicleInformationStep, RentalConditionsStep, VehiclePhotosContactStep];
const LAST = STEPS.length - 1;
/** A second tap on Next lands on the button that takes its place, which on the last step sends the form. */
const DOUBLE_TAP_MS = 500;

const RentalListingHeader = ({ typeKey, onBack }) => (
  <header className="flex items-center gap-1">
    <BackButton onBack={onBack} />
    <div className="min-w-0 flex-1">
      <PageHeading>{LISTING_TYPES[typeKey].action}</PageHeading>
      <p className="text-body text-ink-muted">List your {VEHICLES[typeKey].noun} and start earning.</p>
    </div>
    <VehicleArt type={typeKey} />
  </header>
);

const DOTS = {
  done: 'border-brand-green bg-brand-green text-surface',
  now: 'border-brand-green bg-brand-green text-surface ring-4 ring-tile-green',
  next: 'border-border-strong bg-surface text-ink',
};

const RentalProgressIndicator = ({ step }) => (
  <ol aria-label="Steps" className="grid grid-cols-4">
    {STEPS.map(({ label }, i) => {
      const state = i < step ? 'done' : i === step ? 'now' : 'next';
      return (
        <li
          key={label}
          aria-current={state === 'now' ? 'step' : undefined}
          className="relative flex flex-col items-center gap-1.5 text-center"
        >
          {i < LAST && (
            <span
              aria-hidden="true"
              className={`absolute top-4 left-1/2 h-px w-full ${i < step ? 'bg-brand-green' : 'bg-border-strong'}`}
            />
          )}
          <span
            className={`relative inline-flex h-8 w-8 items-center justify-center rounded-full border text-body font-bold tabular-nums ${DOTS[state]}`}
          >
            {state === 'done' ? <Icon name="check" size={18} /> : i + 1}
          </span>
          <span
            className={`max-w-20 text-caption leading-tight ${state === 'now' ? 'font-extrabold text-ink' : 'font-medium text-ink-muted'}`}
          >
            {state === 'done' && <span className="sr-only">Done: </span>}
            {label}
          </span>
        </li>
      );
    })}
  </ol>
);

/**
 * Rents out a bike or a car in four steps, or edits the given one. It is one form: every step stays on the page and
 * only the current one shows, so what was typed and uploaded is still there on the way back.
 */
export function RentalForm({ typeKey, listing, user }) {
  const isNew = !listing;
  const hasUploads = useAuthOptions()?.uploads;
  const form = useRef(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [photos, setPhotos] = useState(listing?.photos ?? []);
  const [isUploading, setUploading] = useState(false);
  const { save, send } = useSaveListing(typeKey, listing);
  const movedAt = useRef(0);
  const toFocus = useRef(null); // a field with a problem, or 'step' after moving

  useEffect(() => {
    const target = toFocus.current;
    toFocus.current = null;
    if (!target) return;
    if (target === 'step') {
      window.scrollTo(0, 0);
      form.current.querySelector('[data-step]:not([hidden])').focus({ preventScroll: true });
      return;
    }
    const field = form.current.elements.namedItem(target);
    // Choices side by side are several inputs with one name.
    (field instanceof RadioNodeList ? field[0] : field)?.focus();
  }, [step, errors]);

  function go(next) {
    movedAt.current = Date.now();
    toFocus.current = 'step';
    setStep(next);
  }
  function show(found) {
    const at = stepWith(found);
    setErrors(found);
    if (at === -1) return;
    toFocus.current = STEPS[at].fields.find((name) => found[name]);
    setStep(at);
  }

  function onSubmit(event) {
    event.preventDefault();
    if (save.isPending || isUploading || Date.now() - movedAt.current < DOUBLE_TAP_MS) return;
    const found = problemsIn(step, form.current, isNew);
    if (Object.keys(found).length) show(found);
    else if (step < LAST) go(step + 1);
    else send(form.current, photos, (error) => show(error.fields ?? {}));
  }

  /** A problem goes as soon as its answer changes. */
  function onChange({ target: { name } }) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  const back = step > 0 ? () => go(step - 1) : undefined;
  const isSending = save.isPending;
  return (
    <div className="mx-auto flex w-full max-w-form flex-col gap-4">
      {isNew ? (
        <RentalListingHeader typeKey={typeKey} onBack={isSending ? () => {} : back} />
      ) : (
        <p className="text-body text-ink-muted">
          Your changes are checked first, unless you only change whether it is available.
        </p>
      )}
      <RentalProgressIndicator step={step} />
      <form ref={form} noValidate onSubmit={onSubmit} onChange={onChange} className="flex flex-col gap-4">
        {PARTS.map((Part, i) => (
          <div
            key={STEPS[i].label}
            role="group"
            aria-label={`Step ${i + 1} of ${STEPS.length}: ${STEPS[i].label}`}
            data-step
            tabIndex={-1}
            hidden={i !== step}
            className={i === step ? 'flex flex-col gap-4 outline-none' : ''}
          >
            <Part
              typeKey={typeKey}
              listing={listing}
              errors={errors}
              isNew={isNew}
              user={user}
              hasUploads={hasUploads}
              photos={photos}
              onPhotos={setPhotos}
              onBusy={setUploading}
            />
          </div>
        ))}
        {step === LAST && <FormError error={save.error} />}
        <div className="flex gap-3">
          {step > 0 && (
            <Button onClick={back} disabled={isSending} variant="outline" size="lg" className="shrink-0">
              <Icon name="arrow_back" size={18} />
              Back
            </Button>
          )}
          <Button
            key={step}
            type="submit"
            size="lg"
            isBusy={isSending}
            disabled={isUploading}
            className="min-w-0 flex-1"
          >
            {step < LAST ? STEPS[step].next : null}
            {step === LAST && isSending && 'Submitting…'}
            {step === LAST &&
              !isSending &&
              (isNew ? `Submit ${VEHICLES[typeKey].noun} for approval` : 'Save changes')}
            {!isSending && <Icon name={step < LAST ? 'arrow_forward' : 'check'} size={18} />}
          </Button>
        </div>
      </form>
    </div>
  );
}
