import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { FormError, TextArea } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { KINDS } from '../review/kinds.js';
import { useDecision } from '../review/useReviewed.js';

/** What an administrator can refuse, by how the profile stands now. */
const REFUSALS = {
  approved: {
    decision: 'hidden',
    label: 'Hide this profile',
    icon: 'visibility_off',
    prompt: "Tell the owner why you're hiding this profile...",
  },
  pending: {
    decision: 'rejected',
    label: 'Send back',
    icon: 'edit',
    prompt: 'Tell the owner what to change...',
  },
};

const Problem = ({ children }) => (
  <span className="flex items-center gap-1.5">
    <Icon name="info" size={18} />
    {children}
  </span>
);

/** Approve, send back or hide a provider, with a reason the owner reads. The API decides who gets to see this. */
export function ProviderAdminTools({ provider }) {
  const [isRefusing, setRefusing] = useState(false);
  const [isMissing, setMissing] = useState(false);
  const decide = useDecision(KINDS.place, provider);
  const { status } = provider.review;
  const refusal = REFUSALS[status];
  const error = isMissing ? 'Reason for the owner (required)' : decide.error?.fields?.note;

  function onSubmit(event) {
    event.preventDefault();
    const note = new FormData(event.currentTarget).get('note').trim();
    setMissing(!note);
    if (note) decide.mutate({ decision: refusal.decision, note });
  }
  function cancel() {
    setRefusing(false);
    setMissing(false);
    decide.reset();
  }

  return (
    <section
      aria-label="Review"
      className="flex flex-col gap-3 rounded-panel bg-linear-to-br from-tile-green to-surface-soft p-4"
    >
      <div className="flex items-center gap-2">
        <Icon name="person" size={22} />
        <SectionHeading>About the Owner</SectionHeading>
      </div>
      {isRefusing && refusal ? (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
          <TextArea
            label="Reason for the owner"
            isLabelHidden
            name="note"
            rows={3}
            maxLength={300}
            placeholder={refusal.prompt}
            onChange={() => setMissing(false)}
            error={error && <Problem>{error}</Problem>}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Button type="submit" variant="quiet" size="lg" isBusy={decide.isPending} className="shadow-card">
              <Icon name={refusal.icon} size={18} />
              {refusal.label}
            </Button>
            <Button onClick={cancel} variant="dangerText" size="lg">
              Cancel
            </Button>
          </div>
        </form>
      ) : (
        <div className="flex flex-wrap gap-2">
          {status !== 'approved' && (
            <Button
              size="lg"
              isBusy={decide.isPending}
              onClick={() => decide.mutate({ decision: 'approved' })}
            >
              Approve
            </Button>
          )}
          {refusal && (
            <Button onClick={() => setRefusing(true)} variant="quiet" size="lg" className="shadow-card">
              <Icon name={refusal.icon} size={18} />
              {refusal.label}
            </Button>
          )}
        </div>
      )}
      <FormError error={decide.error} />
    </section>
  );
}
