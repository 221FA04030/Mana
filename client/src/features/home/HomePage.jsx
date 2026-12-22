import { SampleNotice } from '../../components/SampleNotice.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { CategoryRail } from './components/CategoryRail.jsx';
import { DiscoverBanner } from './components/DiscoverBanner.jsx';
import { FeatureGrid } from './components/FeatureGrid.jsx';
import { HeroCarousel } from './components/HeroCarousel.jsx';
import { HomeSections } from './components/HomeSections.jsx';
import { Welcome } from './components/Welcome.jsx';
import { useHome } from './useHome.js';

/**
 * Home: the ways in on green, which never wait for data, then what people have published on a warm white
 * sheet. Both grounds reach the edges of the screen; what is on them keeps to the page's width.
 */
export function HomePage() {
  usePageTitle(null);
  const { data, isError, error, refetch } = useHome();

  return (
    <>
      <div className="on-forest bg-doorstep pb-10 text-surface">
        <div className="mx-auto flex max-w-page flex-col gap-4">
          <div className="flex flex-col gap-3">
            <CategoryRail />
            <div className="px-4 empty:hidden">
              <SampleNotice />
            </div>
            <Welcome />
            <HeroCarousel />
          </div>
          <FeatureGrid />
          <DiscoverBanner />
        </div>
      </div>
      <div className="-mt-4 flex-1 rounded-t-card bg-cream pt-6 pb-bar lg:pb-12">
        <div className="mx-auto flex max-w-page flex-col gap-6">
          {isError && !data ? (
            <div className="px-4">
              <LoadError title="Local listings didn't load" error={error} onRetry={refetch} />
            </div>
          ) : (
            <HomeSections home={data} />
          )}
        </div>
      </div>
    </>
  );
}
