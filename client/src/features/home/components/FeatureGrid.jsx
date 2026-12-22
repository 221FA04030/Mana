import { Link } from 'react-router-dom';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { useIsShown } from '../../auth/useModules.js';
import { FEATURES, shownLinks } from '../homeLinks.js';

/** The main parts of the site as photo cards: two across on phones, four from `md`. */
export function FeatureGrid() {
  const features = shownLinks(FEATURES, useIsShown());
  return (
    <nav aria-label="Explore by category" className="px-4">
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {features.map(({ label, about, photo, to }) => (
          <li key={label}>
            <Link
              to={to}
              className="group relative block aspect-feature overflow-hidden rounded-card bg-forest-soft shadow-float"
            >
              <SitePhoto
                name={photo}
                alt=""
                sizes="(min-width: 64rem) 15rem, (min-width: 48rem) 25vw, 50vw"
                className="h-full w-full transition-transform duration-300 motion-safe:group-hover:scale-105"
              />
              <span className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-forest via-forest/75 via-30% to-transparent to-65% p-3">
                <span className="text-reading leading-tight font-extrabold text-surface">{label}</span>
                <span className="mt-0.5 truncate text-caption max-xs:hidden font-medium text-mint-top">
                  {about}
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
