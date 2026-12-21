import { Link } from 'react-router-dom';
import { TILE_CLASSES } from '../config/modules.js';
import { Icon } from './Icon.jsx';

/** "What would you like to add?": one card per type, each opening its form. */
export const TypeChoice = ({ types, base }) => (
  <ul className="grid gap-3 sm:grid-cols-2">
    {Object.entries(types).map(([key, { action, icon, tile }]) => (
      <li key={key}>
        <Link
          to={`${base}?type=${key}`}
          className="flex items-center gap-3 rounded-2xl border border-border p-3 text-[14px] font-bold"
        >
          <span
            className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl ${TILE_CLASSES[tile]}`}
          >
            <Icon name={icon} />
          </span>
          {action}
        </Link>
      </li>
    ))}
  </ul>
);
