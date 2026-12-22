import { IconLinkCard } from './CardLink.jsx';

/** "What would you like to add?": one card per type, each opening its form. */
export const TypeChoice = ({ types, base }) => (
  <ul className="grid gap-3 sm:grid-cols-2">
    {Object.entries(types).map(([key, { action, icon, tile }]) => (
      <li key={key}>
        <IconLinkCard to={`${base}?type=${key}`} icon={icon} tile={tile} label={action} />
      </li>
    ))}
  </ul>
);
