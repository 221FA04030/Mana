import { Link } from 'react-router-dom';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { Section } from './Section.jsx';

/** A real corner of the town, opening what is listed there. */
function Spot({ photo, sizes, to, title, children, shape, className = '', isLarge = false }) {
  return (
    <Link to={to} className={`group flex flex-col ${className}`}>
      <SitePhoto
        name={photo}
        sizes={sizes}
        className={`w-full rounded-xl object-bottom md:h-0 md:min-h-0 md:flex-1 ${shape}`}
      />
      <span
        className={`mt-3 block font-display leading-tight font-bold group-hover:underline ${isLarge ? 'text-[23px] md:text-[27px]' : 'text-[19px]'}`}
      >
        {title}
      </span>
      <span className="block text-[14px] leading-snug text-ink-muted">{children}</span>
    </Link>
  );
}

const SMALL = '(min-width: 75rem) 380px, (min-width: 48rem) 33vw, 100vw';

export const AroundTown = () => (
  <Section id="sec-featured" title="Featured in Tenali">
    <div className="grid gap-6 md:h-[34rem] md:grid-cols-3 md:grid-rows-2">
      <Spot
        photo="market"
        sizes="(min-width: 75rem) 780px, (min-width: 48rem) 66vw, 100vw"
        to="/businesses"
        title="The municipal market"
        shape="aspect-4/3 md:aspect-auto"
        className="md:col-span-2 md:row-span-2"
        isLarge
      >
        Fruit and vegetable carts line up outside the Mahatma Gandhi market complex. See shops and businesses
        around town.
      </Spot>
      <Spot
        photo="gandhi-chowk"
        sizes={SMALL}
        to="/search?q=Gandhi%20Chowk"
        title="Gandhi Chowk"
        shape="aspect-16/9 md:aspect-auto"
      >
        What&apos;s listed around the junction
      </Spot>
      <Spot
        photo="bose-road"
        sizes={SMALL}
        to="/search?q=Bose%20Road"
        title="Bose Road"
        shape="aspect-16/9 md:aspect-auto"
      >
        What&apos;s listed along the road
      </Spot>
    </div>
  </Section>
);
