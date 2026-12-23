import { useEffect, useRef, useState } from 'react';
import { BackButton } from '../../components/BackButton.jsx';
import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { useAuthOptions } from '../auth/useAuth.js';
import { problemsIn, stepWith } from './listingSteps.js';
import { useSaveListing } from './useSaveListing.js';

/** A second tap on Next lands on the button that takes its place, which on the last step sends the form. */
const DOUBLE_TAP_MS = 500;

const DOTS = {
  done: 'border-brand-green bg-brand-green text-surface',
  now: 'border-brand-green bg-brand-green text-surface ring-4 ring-tile-green',
  next: 'border-border-strong bg-surface text-ink',
};

const Progress = ({ steps, step }) => (
  <ol aria-label="Steps" className="grid grid-cols-4">
    {steps.map(({ label }, i) => {
      const state = i < step ? 'done' : i === step ? 'now' : 'next';
      return (
        <li
          key={label}
          aria-current={state === 'now' ? 'step' : undefined}
          className="relative flex flex-col items-center gap-1.5 text-center"
        >
          {i < steps.length - 1 && (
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
 * Adds a listing step by step, or edits the given one. It is one form: every step stays on the page and only the
 * current one shows, so what was typed and uploaded is still there on the way back. `steps` are from
 * listingSteps.js and `parts` draws each; `title`, `about` and `art` head a new listing, `editNote` an edit.
 */
export function StepForm({ typeKey, listing, user, steps, parts, title, about, art, submit, editNote }) {
  const last = steps.length - 1;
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
    const at = stepWith(steps, found);
    setErrors(found);
    if (at === -1) return;
    toFocus.current = steps[at].fields.find((name) => found[name]);
    setStep(at);
  }

  function onSubmit(event) {
    event.preventDefault();
    if (save.isPending || isUploading || Date.now() - movedAt.current < DOUBLE_TAP_MS) return;
    const found = problemsIn(steps[step], form.current, isNew);
    if (Object.keys(found).length) show(found);
    else if (step < last) go(step + 1);
    else send(form.current, photos, (error) => show(error.fields ?? {}));
  }

  /** A problem goes as soon as its answer changes. */
  function onChange({ target: { name } }) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  const back = step > 0 ? () => go(step - 1) : undefined;
  const isSending = save.isPending;
  let label = isNew ? submit : 'Save changes';
  if (isSending) label = 'Submitting…';
  else if (step < last) label = steps[step].next;
  return (
    <div className="mx-auto flex w-full max-w-form flex-col gap-4">
      {isNew ? (
        <header className="flex items-center gap-1">
          <BackButton onBack={isSending ? () => {} : back} />
          <div className="min-w-0 flex-1">
            <PageHeading>{title}</PageHeading>
            <p className="text-body text-ink-muted">{about}</p>
          </div>
          {art}
        </header>
      ) : (
        editNote && <p className="text-body text-ink-muted">{editNote}</p>
      )}
      <Progress steps={steps} step={step} />
      <form ref={form} noValidate onSubmit={onSubmit} onChange={onChange} className="flex flex-col gap-4">
        {parts.map((Part, i) => (
          <div
            key={steps[i].label}
            role="group"
            aria-label={`Step ${i + 1} of ${steps.length}: ${steps[i].label}`}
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
        {step === last && <FormError error={save.error} />}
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
            {label}
            {!isSending && <Icon name={step < last ? 'arrow_forward' : 'check'} size={18} />}
          </Button>
        </div>
      </form>
    </div>
  );
}
