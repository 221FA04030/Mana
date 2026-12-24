import { useEffect, useRef, useState } from 'react';
import { BackButton } from './BackButton.jsx';
import { Button } from './Button.jsx';
import { FormError } from './Field.jsx';
import { PageHeading } from './Heading.jsx';
import { Icon } from './Icon.jsx';
import { useAuthOptions } from '../features/auth/useAuth.js';
import { t } from '../i18n/t.js';

/** A second tap on Next lands on the button that takes its place, which on the last step sends the form. */
const DOUBLE_TAP_MS = 500;

const DOTS = {
  done: 'border-brand-green bg-brand-green text-on-color',
  now: 'border-brand-green bg-brand-green text-on-color ring-4 ring-tile-green',
  next: 'border-border-strong bg-surface text-ink',
};

const COLUMNS = { 3: 'grid-cols-3', 4: 'grid-cols-4' };

const Progress = ({ steps, step }) => (
  <ol aria-label={t('common.steps')} className={`grid ${COLUMNS[steps.length]}`}>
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
            {state === 'done' && <span className="sr-only">{t('common.done')} </span>}
            {label}
          </span>
        </li>
      );
    })}
  </ol>
);

/**
 * A form asked step by step. It is one form: every step stays on the page and only the current one shows, so what was
 * typed and uploaded is still there on the way back. A step is { label, next, fields, draw }: the name under its dot,
 * its button's words, the API's fields it asks for, and `draw(shared)` for what it shows. `check(step, form, isNew)`
 * gives its problems as { field: message }, and `send(form, photos, onError)` sends everything. `title`, `about` and
 * `art` head a new item; an edit has its page's own heading, and `editNote`.
 */
export function Wizard({
  steps,
  isNew,
  savedPhotos,
  save,
  send,
  check,
  title,
  about,
  art,
  submit,
  editNote,
}) {
  const last = steps.length - 1;
  const hasUploads = useAuthOptions()?.uploads;
  const form = useRef(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState({});
  const [photos, setPhotos] = useState(savedPhotos ?? []);
  const [isUploading, setUploading] = useState(false);
  const movedAt = useRef(0);
  // Once it is saved too: the form stays until the next page is here, and must not be sent again meanwhile.
  const isSending = save.isPending || save.isSuccess;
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
    const at = steps.findIndex(({ fields }) => fields.some((name) => found[name]));
    setErrors(found);
    if (at === -1) return;
    toFocus.current = steps[at].fields.find((name) => found[name]);
    setStep(at);
  }

  function onSubmit(event) {
    event.preventDefault();
    if (isSending || isUploading || Date.now() - movedAt.current < DOUBLE_TAP_MS) return;
    const found = check(steps[step], form.current, isNew);
    if (Object.keys(found).length) show(found);
    else if (step < last) go(step + 1);
    else send(form.current, photos, (error) => show(error.fields ?? {}));
  }

  /** A problem goes as soon as its answer changes. */
  function onChange({ target: { name } }) {
    if (errors[name]) setErrors({ ...errors, [name]: undefined });
  }

  const back = step > 0 ? () => go(step - 1) : undefined;
  let label = submit;
  if (isSending) label = t('common.submitting');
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
        {steps.map(({ label: name, draw }, i) => (
          <div
            key={name}
            role="group"
            aria-label={t('common.stepIOfCountName', { i: i + 1, count: steps.length, name })}
            data-step
            tabIndex={-1}
            hidden={i !== step}
            className={i === step ? 'flex flex-col gap-4 outline-none' : ''}
          >
            {draw({ errors, isNew, hasUploads, photos, onPhotos: setPhotos, onBusy: setUploading })}
          </div>
        ))}
        {step === last && <FormError error={save.error} />}
        <div className="flex gap-3">
          {step > 0 && (
            <Button onClick={back} disabled={isSending} variant="outline" size="lg" className="shrink-0">
              <Icon name="arrow_back" size={18} />
              {t('common.back')}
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
