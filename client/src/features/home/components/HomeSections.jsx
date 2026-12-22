import { EmptyNote } from '../../../components/EmptyNote.jsx';
import { Skeleton } from '../../../components/Skeleton.jsx';
import { cardClass } from '../../../components/surfaces.js';
import { PromotionCard } from '../../offers/PromotionCard.jsx';
import { PlaceCard } from '../../places/PlaceCard.jsx';
import { EventCard, ListingCard, PostCard, ServiceRow } from './cards.jsx';
import { Rail, Section, Stack } from './Section.jsx';

function StaysAndEvents({ stays = [], events = [], isLoading }) {
  const items = [
    ...stays.map((item) => ({ item, Card: PlaceCard })),
    ...events.map((item) => ({ item, Card: EventCard })),
  ];
  return (
    <Section id="sec-hotels" title="Stay & Events in Tenali" seeAll={stays.length ? '/hotels' : '/events'}>
      <Rail
        items={items}
        isLoading={isLoading}
        skeleton="h-card-photo w-56"
        empty="No stays or events listed yet."
      >
        {({ item, Card }) => (
          <li key={item.id} className="w-56 shrink-0">
            <Card item={item} />
          </li>
        )}
      </Rail>
    </Section>
  );
}

function ProsAndBusinesses({ services = [], businesses = [], isLoading }) {
  const nothing = !isLoading && !services.length && !businesses.length;
  return (
    <Section
      id="sec-services"
      title="Local Pros & Businesses"
      seeAll={services.length ? '/services' : '/businesses'}
    >
      {nothing && (
        <div className="px-4">
          <EmptyNote>No services or businesses listed yet.</EmptyNote>
        </div>
      )}
      {isLoading && (
        <div className="px-4">
          <Skeleton className="h-76" />
        </div>
      )}
      {services.length > 0 && (
        <ul className={`mx-4 divide-y divide-border overflow-hidden ${cardClass}`}>
          {services.map((item) => (
            <li key={item.id}>
              <ServiceRow item={item} />
            </li>
          ))}
        </ul>
      )}
      {(isLoading || businesses.length > 0) && (
        <Stack items={businesses} isLoading={isLoading} skeleton="h-card-place">
          {(item) => <PlaceCard item={item} />}
        </Stack>
      )}
    </Section>
  );
}

/** Every listing section, top to bottom. `home` is undefined while it loads. */
export function HomeSections({ home }) {
  const isLoading = !home;
  return (
    <>
      <Section id="sec-community" title="Community Around You" seeAll="/community">
        <Rail
          items={home?.community}
          isLoading={isLoading}
          skeleton="h-card-post w-card-post"
          empty="No posts yet."
        >
          {(post) => (
            <li key={post.id} className="w-card-post shrink-0">
              <PostCard post={post} />
            </li>
          )}
        </Rail>
      </Section>
      <Section id="sec-marketplace" title="Buy & Sell in Tenali" seeAll="/marketplace">
        <Rail
          items={home?.marketplace}
          isLoading={isLoading}
          skeleton="h-card-product w-44"
          empty="Nothing for sale yet."
        >
          {(item) => (
            <li key={item.id} className="w-44 shrink-0">
              <ListingCard item={item} />
            </li>
          )}
        </Rail>
      </Section>
      <Section id="sec-rides" title="Find Your Ride" seeAll="/bikes">
        <Rail
          items={home?.rides}
          isLoading={isLoading}
          skeleton="h-card-photo w-52"
          empty="No bikes or cars for rent yet."
        >
          {(item) => (
            <li key={item.id} className="w-52 shrink-0">
              <ListingCard item={item} />
            </li>
          )}
        </Rail>
      </Section>
      <Section id="sec-houses" title="Find Your Next Home" seeAll="/houses">
        <Stack items={home?.homes} isLoading={isLoading} skeleton="h-card-row" empty="No homes for rent yet.">
          {(item) => <ListingCard item={item} />}
        </Stack>
      </Section>
      <Section id="sec-food" title="Explore Street Food & Dining" seeAll="/street-food">
        <Rail
          items={home?.food}
          isLoading={isLoading}
          skeleton="h-card-photo w-52"
          empty="No food places listed yet."
        >
          {(item) => (
            <li key={item.id} className="w-52 shrink-0">
              <PlaceCard item={item} />
            </li>
          )}
        </Rail>
      </Section>
      <StaysAndEvents stays={home?.stays} events={home?.events} isLoading={isLoading} />
      <ProsAndBusinesses services={home?.services} businesses={home?.businesses} isLoading={isLoading} />
      <Section id="sec-offers" title="Local Offers & Deals" seeAll="/offers">
        <Stack
          items={home?.offers}
          isLoading={isLoading}
          skeleton="h-card-offer"
          empty="No offers right now."
        >
          {(item) => <PromotionCard item={item} />}
        </Stack>
      </Section>
    </>
  );
}
