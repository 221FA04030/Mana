import { Link } from 'react-router-dom';
import { IconTile } from '../../../components/IconTile.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { MODULES } from '../../../config/modules.js';

/** Two rows of four on phones. Every other category is under Discover and in the menu. */
const SHORTCUTS = MODULES.slice(0, 8);

export function ShortcutGrid() {
  return (
    <nav aria-label="Categories" className={`mx-4 px-2 py-3 ${cardClass}`}>
      <ul className="grid grid-cols-4 gap-y-2 text-center sm:grid-cols-8">
        {SHORTCUTS.map(({ key, label, icon, tile, path }) => (
          <li key={key}>
            <Link
              to={path}
              className="flex h-full flex-col items-center gap-1.5 rounded-control px-0.5 py-1.5 transition-transform active:scale-95"
            >
              <IconTile icon={icon} tile={tile} />
              <span className="text-caption leading-tight font-semibold text-ink">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
