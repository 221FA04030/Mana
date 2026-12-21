import { Link } from 'react-router-dom';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { PlaceEntry } from './PlaceEntry.jsx';
import { Empty, Loading, Section } from './Section.jsx';

const HALVES = [
  { photo: 'garelu', dish: 'Garelu', title: 'Street food', to: '/street-food', type: 'street-food' },
  { photo: 'meals', dish: 'An Andhra meal', title: 'Restaurants', to: '/restaurants', type: 'restaurant' },
];
const MOST = 3;

function Half({ photo, dish, title, to, type, places }) {
  const shown = places?.filter((place) => place.type === type).slice(0, MOST);
  return (
    <div>
      <Link to={to} className="group block">
        <SitePhoto
          name={photo}
          sizes="(min-width: 75rem) 560px, (min-width: 48rem) 48vw, 100vw"
          className="aspect-16/9 h-auto w-full rounded-xl"
        />
        <span className="mt-3 mb-2 flex items-baseline justify-between gap-3">
          <span className="font-display text-[21px] font-bold group-hover:underline">{title}</span>
          <span className="text-[12px] text-ink-muted">Pictured: {dish}</span>
        </span>
      </Link>
      {!shown && <Loading className="h-52" />}
      {shown?.length === 0 && (
        <Empty to={`/places/new?type=${type}`} action="Add one">
          Nothing listed yet.
        </Empty>
      )}
      <ul>
        {shown?.map((place) => (
          <li key={place.id}>
            <PlaceEntry place={place} />
          </li>
        ))}
      </ul>
    </div>
  );
}

export const Food = ({ places }) => (
  <Section id="sec-food" title="Local favourites">
    <div className="grid gap-10 md:grid-cols-2 md:gap-8">
      {HALVES.map((half) => (
        <Half key={half.type} {...half} places={places} />
      ))}
    </div>
  </Section>
);
