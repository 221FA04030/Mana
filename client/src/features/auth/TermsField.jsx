import { useId, useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';

const TERMS = [
  [
    'Your account',
    'Give your real name and your own mobile number and email. Keep your password to yourself: you are responsible for what is done with your account.',
  ],
  [
    'What you post',
    'Post only what is true, lawful and yours to share. No abuse, fraud, spam, or anything that puts someone at risk. You keep what you write and the photos you add, and let ManaTenali show them here.',
  ],
  [
    'Checks',
    'Some posts are checked before others can see them. The team can hide or remove a post, or suspend an account, that breaks these terms.',
  ],
  [
    'Buying, selling and renting',
    'Deals are between you and the other person. ManaTenali is not a party to them and does not take payments. Meet in person and check before you pay.',
  ],
  [
    'Your details',
    'Your mobile number and email are used for your account and are not shown on your profile. A number you add to a listing or a business is shown with it.',
  ],
];

const TermsDialog = ({ onClose }) => (
  <Dialog title="Terms & Conditions" onClose={onClose}>
    <dl className="flex flex-col gap-3 text-reading leading-relaxed">
      {TERMS.map(([title, words]) => (
        <div key={title}>
          <dt className="font-bold">{title}</dt>
          <dd className="text-ink-muted">{words}</dd>
        </div>
      ))}
    </dl>
    <Button variant="leaf" size="xl" onClick={onClose}>
      Close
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
            aria-label="Agree with Terms & Conditions"
            aria-invalid={Boolean(error)}
            aria-describedby={error && id}
            className="h-5 w-5 accent-leaf"
          />
          Agree with
        </label>
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="min-h-control font-bold text-leaf underline underline-offset-4 hover:text-leaf-deep"
        >
          Terms &amp; Conditions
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
