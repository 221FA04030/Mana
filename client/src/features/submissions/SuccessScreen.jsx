import { useEffect, useRef } from 'react';
import { Button } from '../../components/Button.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { cardClass } from '../../components/surfaces.js';
import { Tick } from '../../components/Tick.jsx';
import { stepsOf } from './submission.js';
import { Timeline } from './Timeline.jsx';
import { t } from '../../i18n/t.js';

/** Fills the screen once the API has taken a submission. What it says about approval is what the API says. */
export function SuccessScreen({ submission, onClose }) {
  const dialog = useRef(null);
  const { isPending, isLive, noun, name, page, words } = submission;
  let next = { to: '/', label: t('common.goToHome') };
  if (words) next = words.another;
  else if (isLive)
    next = {
      to: page,
      label: t('submissions.viewYourNoun', { noun: noun[0].toUpperCase() + noun.slice(1) }),
    };
  useEffect(() => {
    const element = dialog.current;
    if (!element.open) element.showModal();
    return () => element.close();
  }, []);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="sent-title"
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-y-auto bg-linear-to-b from-mint-top to-surface p-0 text-ink"
    >
      <div className="mx-auto flex min-h-full max-w-narrow flex-col items-center justify-center gap-4 px-6 py-10 text-center">
        <Tick />
        <div className="mt-2 flex flex-col gap-1.5">
          <SectionHeading id="sent-title">
            <span className="text-welcome">{words?.title ?? t('submissions.submittedSuccessfully')}</span>
          </SectionHeading>
          <p className="text-reading text-ink-muted">
            {words && isPending ? words.review : t('submissions.yourSubmissionHasBeenReceived')}
          </p>
          <p className="text-reading font-bold break-words">{name}</p>
        </div>
        {words && isPending && (
          <div className={`w-full p-4 text-left ${cardClass}`}>
            <Timeline steps={stepsOf(submission)} />
          </div>
        )}
        {!words && isPending && (
          <div className="flex flex-col items-center gap-2 rounded-card border border-warning/40 bg-tile-amber px-5 py-4 text-gold-ink">
            <span className="inline-flex items-center gap-1.5 text-body font-extrabold">
              <Icon name="hourglass_top" size={18} />
              {t('common.pendingApproval2')}
            </span>
            <p className="text-body">{t('submissions.yourSubmissionIsWaitingFor')}</p>
          </div>
        )}
        {isLive && (
          <p className="rounded-card bg-tile-green px-5 py-4 text-body font-bold text-brand-green-dark">
            {t('submissions.yourNounDidNotNeed', { noun })}
          </p>
        )}
        <div className="mt-4 flex w-full flex-col gap-2.5">
          <Button size="lg" onClick={onClose} className="w-full">
            {words ? t('submissions.viewListingStatus') : t('submissions.viewSubmissionStatus')}
          </Button>
          <Button size="lg" variant="quiet" to={next.to} replace className="w-full">
            {next.label}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
