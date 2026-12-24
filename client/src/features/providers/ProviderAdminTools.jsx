import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { FormError, TextArea } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { KINDS } from '../review/kinds.js';
import { useDecision } from '../review/useReviewed.js';
import { t } from '../../i18n/t.js';

/** What an administrator can refuse, by how the profile stands now. */
const REFUSALS = {
  approved: {
    decision: 'hidden',
    get label() {
      return t('providers.hideThisProfile');
    },
    icon: 'visibility_off',
    get prompt() {
      return t('providers.tellTheOwnerWhyYoure');
    },
  },
  pending: {
    decision: 'rejected',
    get label() {
      return t('common.sendBack');
    },
    icon: 'edit',
    get prompt() {
      return t('providers.tellTheOwnerWhatTo');
    },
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
  const error = isMissing ? t('providers.reasonForTheOwnerRequired') : decide.error?.fields?.note;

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
      aria-label={t('common.review')}
      className="flex flex-col gap-3 rounded-panel bg-linear-to-br from-tile-green to-surface-soft p-4"
    >
      <div className="flex items-center gap-2">
        <Icon name="person" size={22} />
        <SectionHeading>{t('providers.aboutTheOwner')}</SectionHeading>
      </div>
      {isRefusing && refusal ? (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
          <TextArea
            label={t('common.reasonForTheOwner')}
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
              {t('common.cancel')}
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
              {t('common.approve')}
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
