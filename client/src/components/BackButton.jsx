import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon.jsx';

/** Whether this visit has an earlier page. The browser's router numbers its pages; elsewhere the first has no key. */
const hasPrevious = (key) => {
  const number = window.history.state?.idx;
  return number === undefined ? key !== 'default' : number > 0;
};

/** The arrow at the top left of every page but Home: to where the person came from, or Home from a shared link. */
export function BackButton({ isOnPhoto = false }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  return (
    <button
      type="button"
      aria-label="Back"
      onClick={() => (hasPrevious(key) ? navigate(-1) : navigate('/', { replace: true }))}
      className={`-ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${isOnPhoto ? 'text-surface hover:bg-forest-mid' : 'text-brand-green-dark hover:bg-tile-green'}`}
    >
      <Icon name="arrow_back" size={24} />
    </button>
  );
}
