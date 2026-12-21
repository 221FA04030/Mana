import { Link, useNavigate } from 'react-router-dom';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { quietButton } from '../../components/PagedList.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { useAction, useGuard } from '../auth/useAuth.js';

/** The seller's number, asked for one listing at a time by signed-in people. */
export function Contact({ listing }) {
  const guard = useGuard();
  const contact = useAction(() => apiSend('POST', `/listings/${listing.id}/contact`));
  const phone = contact.data?.data.phone;
  if (!phone) {
    return (
      <>
        <button
          type="button"
          disabled={contact.isPending}
          onClick={() => guard(() => contact.mutate())}
          className={`${pillButton} h-11 w-full disabled:opacity-60`}
        >
          Show phone number
        </button>
        <FormError error={contact.error} />
      </>
    );
  }
  const text = encodeURIComponent(`Hi, I saw "${listing.title}" on Mana Tenali. Is it still available?`);
  return (
    <div className="flex flex-wrap gap-2">
      <a
        href={`tel:${phone}`}
        className={`${pillButton} inline-flex h-11 flex-1 items-center justify-center whitespace-nowrap`}
      >
        Call {phone}
      </a>
      <a
        href={`https://wa.me/${phone.slice(1)}?text=${text}`}
        target="_blank"
        rel="noreferrer"
        className={`${quietButton} inline-flex h-11 items-center`}
      >
        WhatsApp
      </a>
    </div>
  );
}

export function SaveButton({ listing }) {
  const guard = useGuard();
  const save = useAction((next) => apiSend(next ? 'PUT' : 'DELETE', `/listings/${listing.id}/saved`), {
    refresh: [
      ['listing', listing.id],
      ['listings', 'saved'],
    ],
  });
  const isSaved = save.isPending ? save.variables : listing.isSaved;
  return (
    <>
      <button
        type="button"
        aria-pressed={isSaved}
        disabled={save.isPending}
        onClick={() => guard(() => save.mutate(!isSaved))}
        className={`${quietButton} inline-flex items-center gap-1.5 ${isSaved ? 'text-coral-red' : ''}`}
      >
        <Icon name={isSaved ? 'favorite_fill' : 'favorite'} size={16} />
        {isSaved ? 'Saved' : 'Save'}
      </button>
      <FormError error={save.error} />
    </>
  );
}

const NOTES = {
  active: () => 'This is your listing. Everyone can see it.',
  closed: (type) => `Marked "${type.closed}". Only you can see it.`,
  hidden: () => 'A moderator hid this listing. Only you can see it.',
};

export function OwnerTools({ listing, type }) {
  const navigate = useNavigate();
  const isActive = listing.status === 'active';
  const setStatus = useAction((status) => apiSend('PATCH', `/listings/${listing.id}/status`, { status }), {
    refresh: [['listing'], ['listings'], ['home']],
  });
  const remove = useAction(() => apiSend('DELETE', `/listings/${listing.id}`), {
    refresh: [['listings'], ['home']],
  });
  const isBusy = setStatus.isPending || remove.isPending;
  const leave = () => navigate('/activity', { replace: true });
  return (
    <div className="flex flex-col gap-2 rounded-2xl bg-surface-soft p-3">
      <p className="text-[12px] font-bold text-ink-muted">{NOTES[listing.status](type)}</p>
      <div className="flex flex-wrap items-center gap-2">
        <Link to={`/listings/${listing.id}/edit`} className={quietButton}>
          Edit
        </Link>
        {listing.status !== 'hidden' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => setStatus.mutate(isActive ? 'closed' : 'active')}
            className={quietButton}
          >
            {isActive ? `Mark as ${type.closed.toLowerCase()}` : 'Show it again'}
          </button>
        )}
        <ConfirmButton
          label="Delete"
          question="Delete this listing?"
          disabled={isBusy}
          onConfirm={() => remove.mutate(undefined, { onSuccess: leave })}
        />
      </div>
      <FormError error={setStatus.error ?? remove.error} />
    </div>
  );
}
