import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon.jsx';
import { moduleLink, MODULES, TILE_CLASSES } from '../../config/modules.js';
import { usePageTitle } from '../../lib/usePageTitle.js';

export function ExplorePage() {
  usePageTitle('Explore');
  return (
    <div className="flex flex-col gap-3 px-4">
      <h1 className="text-[17px] font-extrabold">Explore Tenali</h1>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {MODULES.map((module) => {
          const { key, label, icon, tile, about } = module;
          return (
            <li key={key}>
              <Link
                to={moduleLink(module)}
                className="flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 shadow-xs hover:bg-surface-soft"
              >
                <span
                  className={`inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${TILE_CLASSES[tile]}`}
                >
                  <Icon name={icon} />
                </span>
                <span className="min-w-0">
                  <span className="block text-[14px] font-bold">{label}</span>
                  <span className="block text-[12px] text-ink-muted">{about}</span>
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
