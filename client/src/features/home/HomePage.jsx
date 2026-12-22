import { usePageTitle } from '../../lib/usePageTitle.js';
import { HeroCarousel } from './components/HeroCarousel.jsx';
import { LocalBusinessBanner } from './components/LocalBusinessBanner.jsx';
import { QuickServices } from './components/QuickServices.jsx';
import { WhatsHappening } from './components/WhatsHappening.jsx';
import { useHome } from './useHome.js';

/** Home, as Docs/home_page_refrence.png draws it. Only What's Happening waits for data. */
export function HomePage() {
  usePageTitle(null);
  const query = useHome();
  return (
    <div className="flex flex-col gap-5 md:gap-8">
      <h1 className="sr-only">ManaTenali home</h1>
      <HeroCarousel />
      <QuickServices />
      <WhatsHappening query={query} />
      <LocalBusinessBanner />
    </div>
  );
}
