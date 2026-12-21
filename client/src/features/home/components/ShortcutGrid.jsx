import { Link } from 'react-router-dom';
import { Icon } from '../../../components/Icon.jsx';
import { moduleLink, MODULES, TILE_CLASSES } from '../../../config/modules.js';

const SHORTCUTS = [
  ...MODULES.filter((m) => m.key !== 'offers').map((m) => ({ ...m, to: moduleLink(m) })),
  { key: 'more', label: 'More', icon: 'apps', tile: 'gray', to: '/explore' },
];

export function ShortcutGrid() {
  return (
    <nav aria-label="Categories" className="px-4">
      <ul className="grid grid-cols-4 gap-x-2 gap-y-4 text-center sm:grid-cols-6">
        {SHORTCUTS.map(({ key, label, icon, tile, to }) => (
          <li key={key}>
            <Link to={to} className="flex flex-col items-center gap-1.5 rounded-2xl">
              <span
                className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${TILE_CLASSES[tile]}`}
              >
                <Icon name={icon} />
              </span>
              <span className="text-[11px] leading-tight font-semibold text-ink">{label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
