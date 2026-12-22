import { Link } from 'react-router-dom';
import { IconTile } from '../../../components/IconTile.jsx';
import { MODULES } from '../../../config/modules.js';

const SHORTCUTS = [
  ...MODULES.filter((m) => m.key !== 'offers').map((m) => ({ ...m, to: m.path })),
  { key: 'more', label: 'More', icon: 'apps', tile: 'gray', to: '/explore' },
];

export function ShortcutGrid() {
  return (
    <nav aria-label="Categories" className="px-4">
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 text-center sm:grid-cols-6">
        {SHORTCUTS.map(({ key, label, icon, tile, to }) => (
          <li key={key}>
            <Link to={to} className="flex flex-col items-center gap-1.5 rounded-card">
              <IconTile icon={icon} tile={tile} />
              <span className="text-caption leading-tight font-semibold text-ink">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
