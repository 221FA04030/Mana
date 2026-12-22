import { LoadError } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { HeroCarousel } from './components/HeroCarousel.jsx';
import { HomeSections } from './components/HomeSections.jsx';
import { ShortcutGrid } from './components/ShortcutGrid.jsx';
import { Welcome } from './components/Welcome.jsx';
import { useHome } from './useHome.js';

/** Home. The greeting, the hero and the shortcuts never wait for data. */
export function HomePage() {
  usePageTitle(null);
  const { data, isError, error, refetch } = useHome();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <Welcome />
        <HeroCarousel />
        <ShortcutGrid />
      </div>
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
