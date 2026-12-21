import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { MODULES } from '../../../config/modules.js';

/** Every category, the everyday ones first. */
const ORDER =
  'restaurants streetfood businesses services offers events houses bikes cars hotels marketplace community';
const CATEGORIES = ORDER.split(' ').map((key) => MODULES.find((module) => module.key === key));

export function CategoryBar() {
  return (
    <nav aria-label="Categories" className="border-b border-border bg-surface">
      <ul className="wrap grid grid-cols-4 py-2 sm:grid-cols-6 lg:grid-cols-12">
        {CATEGORIES.map(({ key, label, icon, path }) => (
          <li key={key}>
            <Link
              to={path}
              className="flex h-full min-h-19 flex-col items-center gap-1.5 rounded-lg px-1 py-3 text-center text-brand-green hover:bg-mint-top"
            >
              <Icon name={icon} size={24} />
              <span className="text-[12px] leading-tight font-semibold text-ink">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
