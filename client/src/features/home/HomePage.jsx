import { LoadError } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { PromoBanners } from './components/PromoBanners.jsx';
import { ShortcutGrid } from './components/ShortcutGrid.jsx';
import { HomeSections } from './components/HomeSections.jsx';
import { useHome } from './useHome.js';

const NO_BANNERS = [];

/** Home, in the order of the reference design (Docs/). Banners and shortcuts never wait for data. */
export function HomePage() {
  usePageTitle(null);
  const { data, isError, error, refetch } = useHome();

  return (
    <div className="flex flex-col gap-6">
      <h1 className="sr-only">Mana Tenali: everything local in Tenali</h1>
      {data?.isSample && (
        <p
          role="note"
          className="mx-4 rounded-xl bg-tile-amber px-3 py-2 text-[12px] font-semibold text-gold-ink"
        >
          Sample data from the local test database. These people, places and prices are not real listings.
        </p>
      )}
      <PromoBanners banners={data?.banners ?? NO_BANNERS} />
      <ShortcutGrid />
      {isError && !data ? (
        <div className="px-4">
          <LoadError title="Local listings didn't load" error={error} onRetry={refetch} />
        </div>
      ) : (
        <HomeSections home={data} />
      )}
    </div>
  );
}
