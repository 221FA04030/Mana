import { useLocality } from '../../../app/LocalityContext.jsx';
import { ALL_TENALI } from '../../../config/localities.js';
import { PlaceEntry } from './PlaceEntry.jsx';
import { Empty, Loading, MoreLink, Section } from './Section.jsx';

function Column({ title, places, more }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-ink-muted">{title}</h3>
        <MoreLink to={more.to}>{more.label}</MoreLink>
      </div>
      <ul className="border-b border-border">
        {places.map((place) => (
          <li key={place.id}>
            <PlaceEntry place={place} />
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Newest first, from the chosen locality before the rest of town. Not called "popular": nothing measures that. */
export function NearYou({ businesses, services }) {
  const { locality } = useLocality();
  const note = locality === ALL_TENALI ? 'Recently added around town' : `Starting with ${locality}`;
  let content;
  if (!businesses) content = <Loading className="h-80" />;
  else if (!businesses.length && !services.length) {
    content = (
      <Empty to="/places/new" action="Add yours">
        No shops or services are listed yet.
      </Empty>
    );
  } else {
    content = (
      <div className="grid gap-8 md:grid-cols-2 md:gap-12">
        {businesses.length > 0 && (
          <Column title="Shops" places={businesses} more={{ to: '/businesses', label: 'All businesses' }} />
        )}
        {services.length > 0 && (
          <Column title="Services" places={services} more={{ to: '/services', label: 'All services' }} />
        )}
      </div>
    );
  }
  return (
    <Section id="sec-places" title="Shops and services near you" note={note}>
      {content}
    </Section>
  );
}
