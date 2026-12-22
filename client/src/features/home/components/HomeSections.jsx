import { PromotionCard } from '../../offers/PromotionCard.jsx';
import { PlaceCard } from '../../places/PlaceCard.jsx';
import { useHero } from '../useHero.js';
import { EventCard, ListingCard, PostCard } from './cards.jsx';
import { PromoBanners } from './PromoBanners.jsx';
import { Rail, Section } from './Section.jsx';

/** One row of cards that may mix kinds: `items` are { item, Card }. */
function CardRail({ items, width, ...rail }) {
  return (
    <Rail items={items} {...rail} skeleton={`${rail.skeleton} ${width}`}>
      {({ item, Card }) => (
        <li key={item.id} className={`shrink-0 ${width}`}>
          <Card item={item} />
        </li>
      )}
    </Rail>
  );
}

const Post = ({ item }) => <PostCard post={item} />;
const as = (Card, items = []) => items.map((item) => ({ item, Card }));

/** Every listing section, top to bottom. `home` is undefined while it loads. */
export function HomeSections({ home }) {
  const isLoading = !home;
  const { stays = [], services = [], banners = [] } = home ?? {};
  const hero = useHero();
  const inHero = new Set(hero.data?.map(({ id }) => id));
  const otherAds = hero.isPending ? [] : banners.filter(({ id }) => !inHero.has(id));
  return (
    <>
      <Section
        id="sec-community"
        title="Community Around You"
        about="What people nearby are asking and sharing"
        seeAll="/community"
      >
        <CardRail
          items={as(Post, home?.community)}
          isLoading={isLoading}
          width="w-rail-post"
          skeleton="h-card-post"
          empty="No posts yet."
        />
      </Section>
      <PromoBanners banners={otherAds} />
      <Section id="sec-marketplace" title="Buy & Sell in Tenali" seeAll="/marketplace">
        <CardRail
          items={as(ListingCard, home?.marketplace)}
          isLoading={isLoading}
          width="w-44"
          skeleton="h-card-product"
          empty="Nothing for sale yet."
        />
      </Section>
      <Section id="sec-rides" title="Find Your Ride" seeAll="/rentals">
        <CardRail
          items={as(ListingCard, home?.rides)}
          isLoading={isLoading}
          width="w-52"
          skeleton="h-card-photo"
          empty="No bikes or cars for rent yet."
        />
      </Section>
      <Section id="sec-houses" title="Find Your Next Home" seeAll="/houses">
        <CardRail
          items={as(ListingCard, home?.homes)}
          isLoading={isLoading}
          width="w-rail-row"
          skeleton="h-card-row"
          empty="No homes for rent yet."
        />
      </Section>
      <Section id="sec-food" title="Explore Street Food & Dining" seeAll="/street-food">
        <CardRail
          items={as(PlaceCard, home?.food)}
          isLoading={isLoading}
          width="w-52"
          skeleton="h-card-photo"
          empty="No food places listed yet."
        />
      </Section>
      <Section id="sec-hotels" title="Stay & Events in Tenali" seeAll={stays.length ? '/hotels' : '/events'}>
        <CardRail
          items={[...as(PlaceCard, stays), ...as(EventCard, home?.events)]}
          isLoading={isLoading}
          width="w-56"
          skeleton="h-card-photo"
          empty="No stays or events listed yet."
        />
      </Section>
      <Section
        id="sec-services"
        title="Local Pros & Businesses"
        seeAll={services.length ? '/services' : '/businesses'}
      >
        <CardRail
          items={[...as(PlaceCard, services), ...as(PlaceCard, home?.businesses)]}
          isLoading={isLoading}
          width="w-rail-row"
          skeleton="h-card-place"
          empty="No services or businesses listed yet."
        />
      </Section>
      <Section id="sec-offers" title="Local Offers & Deals" seeAll="/offers">
        <CardRail
          items={as(PromotionCard, home?.offers)}
          isLoading={isLoading}
          width="w-rail-row"
          skeleton="h-card-offer"
          empty="No offers right now."
        />
      </Section>
    </>
  );
}
