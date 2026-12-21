import { SampleNotice } from '../../components/SampleNotice.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { AroundTown } from './components/AroundTown.jsx';
import { BuyAndRent } from './components/BuyAndRent.jsx';
import { CategoryBar } from './components/CategoryBar.jsx';
import { Community } from './components/Community.jsx';
import { Events } from './components/Events.jsx';
import { Food } from './components/Food.jsx';
import { Hero } from './components/Hero.jsx';
import { NearYou } from './components/NearYou.jsx';
import { Offers } from './components/Offers.jsx';
import { Promotions } from './components/Promotions.jsx';
import { useHome } from './useHome.js';

/** Hero, categories and town photos never wait for data. Every section handles its own loading and emptiness. */
export function HomePage() {
  usePageTitle(null);
  const { data: home, isError, error, refetch } = useHome();
  return (
    <>
      <Hero />
      <CategoryBar />
      <div className="flex flex-col gap-12 py-6 md:gap-16 md:py-10">
        <SampleNotice />
        <AroundTown />
        {isError && !home ? (
          <div className="wrap">
            <LoadError title="Local listings didn't load" error={error} onRetry={refetch} />
          </div>
        ) : (
          <>
            <Promotions banners={home?.banners} />
            <NearYou businesses={home?.businesses} services={home?.services} />
            <Food places={home?.food} />
            <Offers offers={home?.offers} />
            <Events events={home?.events} />
            <Community posts={home?.community} />
            <BuyAndRent home={home} />
          </>
        )}
      </div>
    </>
  );
}
