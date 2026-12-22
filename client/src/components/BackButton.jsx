import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon.jsx';

/** Back to where the person came from; opened from a shared link there is no such place, so `to` it is. */
export function BackButton({ to, isOnPhoto = false }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const isFirst = key === 'default';
  return (
    <button
      type="button"
      onClick={() => (isFirst ? navigate(to, { replace: true }) : navigate(-1))}
      className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-full text-body font-bold ${isOnPhoto ? '-my-1 h-10 pr-3 text-surface hover:underline' : 'h-control border border-border bg-surface pr-4 pl-3 text-ink shadow-card transition-colors hover:border-border-strong'}`}
    >
      <Icon name="arrow_back" size={18} className={isOnPhoto ? '' : 'text-brand-green'} />
      Back
    </button>
  );
}
