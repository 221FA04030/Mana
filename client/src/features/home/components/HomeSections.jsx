import { PlaceCard } from '../../places/PlaceCard.jsx';
import { EventCard, ListingCard, OfferCard, PostCard, ServiceRow } from './cards.jsx';
import { EmptyNote, Rail, Section, Stack } from './Section.jsx';

function Rides({ items = [], isLoading }) {
  const firstCar = items.findIndex((i) => i.type === 'car');
  return (
    <Section id="sec-bikes" anchors={firstCar < 0 ? ['sec-cars'] : []} title="Find Your Ride" seeAll="/bikes">
      <Rail
        items={items}
        isLoading={isLoading}
        skeleton="h-[190px] w-52"
        empty="No bikes or cars for rent yet."
      >
        {(item, i) => (
          <li key={item.id} id={i === firstCar ? 'sec-cars' : undefined} className="w-52 shrink-0">
            <ListingCard item={item} />
          </li>
        )}
      </Rail>
    </Section>
  );
}

function Food({ items = [], isLoading }) {
  const firstRestaurant = items.findIndex((i) => i.type === 'restaurant');
  return (
    <Section
      id="sec-streetfood"
      anchors={firstRestaurant < 0 ? ['sec-restaurants'] : []}
      title="Explore Street Food & Dining"
      seeAll="/street-food"
    >
      <Rail items={items} isLoading={isLoading} skeleton="h-[190px] w-52" empty="No food places listed yet.">
        {(item, i) => (
          <li
            key={item.id}
            id={i === firstRestaurant ? 'sec-restaurants' : undefined}
            className="w-52 shrink-0"
          >
            <PlaceCard item={item} />
          </li>
        )}
      </Rail>
    </Section>
  );
}

function StaysAndEvents({ stays = [], events = [], isLoading }) {
  const items = [
    ...stays.map((item) => ({ item, Card: PlaceCard })),
    ...events.map((item) => ({ item, Card: EventCard })),
  ];
  const firstEvent = events.length ? stays.length : -1;
  return (
    <Section
      id="sec-hotels"
      anchors={firstEvent < 0 ? ['sec-events'] : []}
      title="Stay & Events in Tenali"
      seeAll="/hotels"
    >
      <Rail
        items={items}
        isLoading={isLoading}
        skeleton="h-[190px] w-56"
        empty="No stays or events listed yet."
      >
        {({ item, Card }, i) => (
          <li key={item.id} id={i === firstEvent ? 'sec-events' : undefined} className="w-56 shrink-0">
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
      anchors={businesses.length ? [] : ['sec-businesses']}
      title="Local Pros & Businesses"
      seeAll="/services"
    >
      {nothing && <EmptyNote>No services or businesses listed yet.</EmptyNote>}
      {services.length > 0 && (
        <ul className="mx-4 divide-y divide-border overflow-hidden rounded-2xl border border-border bg-surface">
          {services.map((item) => (
            <li key={item.id}>
              <ServiceRow item={item} />
            </li>
          ))}
        </ul>
      )}
      {(isLoading || businesses.length > 0) && (
        <Stack id="sec-businesses" items={businesses} isLoading={isLoading} skeleton="h-64">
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
          skeleton="h-[272px] w-[272px]"
          empty="No posts yet."
        >
          {(post) => (
            <li key={post.id} className="w-[272px] shrink-0">
              <PostCard post={post} />
            </li>
          )}
        </Rail>
      </Section>
      <Section id="sec-marketplace" title="Buy & Sell in Tenali" seeAll="/marketplace">
        <Rail
          items={home?.marketplace}
          isLoading={isLoading}
          skeleton="h-[217px] w-44"
          empty="Nothing for sale yet."
        >
          {(item) => (
            <li key={item.id} className="w-44 shrink-0">
              <ListingCard item={item} />
            </li>
          )}
        </Rail>
      </Section>
      <Rides items={home?.rides} isLoading={isLoading} />
      <Section id="sec-houses" title="Find Your Next Home" seeAll="/houses">
        <Stack items={home?.homes} isLoading={isLoading} skeleton="h-[118px]" empty="No homes for rent yet.">
          {(item) => <ListingCard item={item} />}
        </Stack>
      </Section>
      <Food items={home?.food} isLoading={isLoading} />
      <StaysAndEvents stays={home?.stays} events={home?.events} isLoading={isLoading} />
      <ProsAndBusinesses services={home?.services} businesses={home?.businesses} isLoading={isLoading} />
      <Section id="sec-offers" title="Local Offers & Deals">
        <Stack items={home?.offers} isLoading={isLoading} skeleton="h-[104px]" empty="No offers right now.">
          {(item) => <OfferCard item={item} />}
        </Stack>
      </Section>
    </>
  );
}
