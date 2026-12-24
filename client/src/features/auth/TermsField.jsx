import { useId, useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { say, t } from '../../i18n/t.js';

const TERMS = [
  ['common.yourAccount', 'auth.giveYourRealNameAnd'],
  ['auth.whatYouPost', 'auth.postOnlyWhatIsTrue'],
  ['auth.checks', 'auth.somePostsAreCheckedBefore'],
  ['auth.buyingSellingAndRenting', 'auth.dealsAreBetweenYouAnd'],
  ['common.yourDetails', 'auth.yourMobileNumberAndEmail'],
];

const TermsDialog = ({ onClose }) => (
  <Dialog title={t('auth.termsAndConditions')} onClose={onClose}>
    <dl className="flex flex-col gap-3 text-reading leading-relaxed">
      {say(TERMS).map(([title, words]) => (
        <div key={title}>
          <dt className="font-bold">{title}</dt>
          <dd className="text-ink-muted">{words}</dd>
        </div>
      ))}
    </dl>
    <Button variant="leaf" size="xl" onClick={onClose}>
      {t('common.close')}
    </Button>
  </Dialog>
);

/** Agreeing to the terms, which open over the form so that nothing typed is lost. */
export function TermsField({ error }) {
  const id = useId();
  const [isOpen, setOpen] = useState(false);
  return (
    <div>
      <div className="flex min-h-control flex-wrap items-center gap-x-1.5 text-reading">
        <label className="flex min-h-control items-center gap-2.5 font-semibold">
          <input
            name="terms"
            type="checkbox"
            aria-label={t('auth.agreeWithTermsAndConditions')}
            aria-invalid={Boolean(error)}
            aria-describedby={error && id}
            className="h-5 w-5 accent-leaf"
          />
          {t('auth.agreeWith')}
        </label>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-control font-bold text-leaf underline underline-offset-4 hover:text-leaf-deep"
        >
          {t('auth.termsAndConditions')}
        </button>
      </div>
      {error && (
        <p id={id} className="text-small font-semibold text-coral-red">
          {error}
        </p>
      )}
      {isOpen && <TermsDialog onClose={() => setOpen(false)} />}
    </div>
  );
}
