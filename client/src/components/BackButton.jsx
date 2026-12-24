import { useLocation, useNavigate } from 'react-router-dom';
import { Icon } from './Icon.jsx';
import { floatingButtonClass } from './surfaces.js';
import { t } from '../i18n/t.js';

/** Whether this visit has an earlier page. The browser's router numbers its pages; elsewhere the first has no key. */
const hasPrevious = (key) => {
  const number = window.history.state?.idx;
  return number === undefined ? key !== 'default' : number > 0;
};

/** The arrow at the top left of every page but Home: to where the person came from, or Home from a shared link. `onBack` is for a page with steps of its own. */
export function BackButton({ isOnPhoto = false, isFloating = false, onBack }) {
  const navigate = useNavigate();
  const { key } = useLocation();
  const leave = () => (hasPrevious(key) ? navigate(-1) : navigate('/', { replace: true }));
  const look = `-ml-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full transition-colors ${isOnPhoto ? 'text-on-color hover:bg-forest-mid' : 'text-brand-green-dark hover:bg-tile-green'}`;
  return (
    <button
      type="button"
      aria-label={t('common.back')}
      onClick={onBack ?? leave}
      className={isFloating ? floatingButtonClass : look}
    >
      <Icon name="arrow_back" size={24} />
    </button>
  );
}
