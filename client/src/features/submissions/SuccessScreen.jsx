import { useEffect, useRef } from 'react';
import { Button } from '../../components/Button.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';

const Tick = () => (
  <span className="relative inline-flex h-32 w-32 items-center justify-center">
    <span className="absolute inset-0 rounded-full bg-brand-green/20 motion-safe:animate-halo" />
    <svg viewBox="0 0 120 120" aria-hidden="true" className="relative h-28 w-28 motion-safe:animate-pop">
      <circle cx="60" cy="60" r="60" className="fill-brand-green" />
      <path
        d="M34 62L52 80L87 43"
        pathLength="1"
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-surface tick-line motion-safe:animate-draw"
      />
    </svg>
  </span>
);

/** Fills the screen once the API has taken a submission. What it says about approval is what the API says. */
export function SuccessScreen({ submission, onClose }) {
  const dialog = useRef(null);
  const { isPending, isLive, noun, name, page } = submission;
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
            <span className="text-welcome">Submitted Successfully!</span>
          </SectionHeading>
          <p className="text-reading text-ink-muted">Your submission has been received successfully.</p>
          <p className="text-reading font-bold break-words">{name}</p>
        </div>
        {isPending && (
          <div className="flex flex-col items-center gap-2 rounded-card border border-warning/40 bg-tile-amber px-5 py-4 text-gold-ink">
            <span className="inline-flex items-center gap-1.5 text-body font-extrabold">
              <Icon name="hourglass_top" size={18} />
              Pending Approval
            </span>
            <p className="text-body">Your submission is waiting for admin approval.</p>
          </div>
        )}
        {isLive && (
          <p className="rounded-card bg-tile-green px-5 py-4 text-body font-bold text-brand-green-dark">
            Your {noun} did not need approval. It is already live.
          </p>
        )}
        <div className="mt-4 flex w-full flex-col gap-2.5">
          <Button size="lg" onClick={onClose} className="w-full">
            View Submission Status
          </Button>
          <Button size="lg" variant="quiet" to={isLive ? page : '/'} replace className="w-full">
            {isLive ? `View Your ${noun[0].toUpperCase()}${noun.slice(1)}` : 'Go to Home'}
          </Button>
        </div>
      </div>
    </dialog>
  );
}
