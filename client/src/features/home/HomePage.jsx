import { usePageTitle } from '../../lib/usePageTitle.js';
import { CategorySections, LocalBusinesses } from './components/CategorySections.jsx';
import { HeroCarousel } from './components/HeroCarousel.jsx';
import { LocalBusinessBanner } from './components/LocalBusinessBanner.jsx';
import { QuickServices } from './components/QuickServices.jsx';
import { WhatsHappening } from './components/WhatsHappening.jsx';
import { useHome } from './useHome.js';

/** Home: the hero, the shortcuts, a row of cards for each category, what is happening, and local businesses last. */
export function HomePage() {
  usePageTitle(null);
  const query = useHome();
  return (
    <div className="flex flex-col gap-5 md:gap-8">
      <h1 className="sr-only">ManaTenali home</h1>
      <HeroCarousel />
      <QuickServices />
      <CategorySections query={query} />
      <WhatsHappening query={query} />
      <LocalBusinesses query={query} />
      <LocalBusinessBanner />
    </div>
  );
}
