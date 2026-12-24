import { Icon } from './Icon.jsx';
import { SaveButton } from './SaveButton.jsx';
import { ShareButton } from './ShareButton.jsx';
import { panelClass } from './surfaces.js';
import { t } from '../i18n/t.js';
import { localityName } from '../config/localities.js';

/** The white cards an item's page is made of: a home, a place, an event, an offer. Facts nobody gave are left out. */
const known = (facts) => facts.filter(({ value }) => value);

const FactIcon = ({ name, isLarge = false }) => (
  <span
    className={`inline-flex shrink-0 items-center justify-center rounded-control bg-tile-green text-brand-green ${isLarge ? 'h-12 w-12' : 'h-10 w-10'}`}
  >
    <Icon name={name} size={isLarge ? 26 : 22} />
  </span>
);

/** Two to four facts side by side, each a picture and a word or two. One alone says too little for a card. */
export function Highlights({ facts }) {
  const shown = known(facts);
  if (shown.length < 2) return null;
  return (
    <ul aria-label={t('common.highlights')} className={`flex justify-around gap-2 px-2 py-4 ${panelClass}`}>
      {shown.map(({ label, icon, value, short = value }) => (
        <li
          key={label}
          className="flex min-w-0 flex-1 flex-col items-center gap-1.5 text-center text-small leading-tight font-bold"
        >
          <FactIcon name={icon} isLarge />
          <span className="line-clamp-3 max-w-full break-words">{short}</span>
        </li>
      ))}
    </ul>
  );
}

/** Where it is, and the way to see it on a map. `name` helps the map find a shop or a hall. */
export function MapCard({ name, where }) {
  const place = where.filter(Boolean).join(', ');
  if (!place) return null;
  const isTold = /tenali/i.test(place);
  const query = [name, place, !isTold && 'Tenali', 'Andhra Pradesh'].filter(Boolean).join(', ');
  const shown = where.filter(Boolean).map(localityName).join(', ');
  return (
    <div className={`flex min-h-14 flex-wrap items-center gap-x-3 px-4 py-1 ${panelClass}`}>
      <p className="flex min-w-0 flex-1 basis-40 items-center gap-2 text-body break-words">
        <Icon name="location_on" size={22} className="text-brand-green" />
        <span className="min-w-0">{isTold ? shown : t('localities.placeInTenali', { place: shown })}</span>
      </p>
      <a
        href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-control items-center gap-1 text-body font-bold whitespace-nowrap text-brand-green hover:underline"
      >
        {t('common.viewOnMap')}
        <Icon name="arrow_forward" size={20} />
      </a>
    </div>
  );
}

/** Facts with their names, in two columns. */
export function FactGrid({ facts }) {
  const shown = known(facts);
  if (!shown.length) return null;
  return (
    <dl className={`grid grid-cols-2 gap-x-3 gap-y-4 p-4 ${panelClass}`}>
      {shown.map(({ label, icon, value }) => (
        <div key={label} className="flex min-w-0 items-center gap-2.5">
          <FactIcon name={icon} />
          <div className="min-w-0">
            <dt className="text-caption text-ink-muted">{label}</dt>
            <dd className="text-body leading-tight font-bold break-words">{value}</dd>
          </div>
        </div>
      ))}
    </dl>
  );
}

/** What a place has, four to a row: [{ icon, label }]. */
export const IconGrid = ({ items }) => (
  <ul className="grid grid-cols-3 gap-x-2 gap-y-4 xs:grid-cols-4">
    {items.map(({ icon, label }) => (
      <li
        key={label}
        className="flex min-w-0 flex-col items-center gap-1.5 text-center text-small leading-tight font-bold"
      >
        <FactIcon name={icon} isLarge />
        {label}
      </li>
    ))}
  </ul>
);

/** Saving and sharing, at the top of an item's page. `kind` is left out where there is nothing to save. */
export const ItemActions = ({ kind, item, path }) => (
  <>
    {kind && <SaveButton kind={kind} item={item} isIcon />}
    <ShareButton title={item.name ?? item.title} path={path} isFloating />
  </>
);
