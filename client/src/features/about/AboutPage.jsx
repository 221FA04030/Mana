import { Button } from '../../components/Button.jsx';
import { MtLogo } from '../../components/Logo.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';

export function AboutPage() {
  usePageTitle('About Mana Tenali');
  return (
    <Page width="reading">
      <PageTop title="About Mana Tenali" />
      <MtLogo className="h-16 w-16" />
      <p className="text-reading leading-relaxed">
        Mana Tenali brings the town together in one place: what neighbours are saying, things to buy and sell,
        bikes, cars and homes for rent, places to eat and stay, events, offers and local businesses.
      </p>
      <p className="text-reading leading-relaxed">
        Everything here is added by people and businesses in and around Tenali. You deal with them directly:
        Mana Tenali takes no bookings and no payments.
      </p>
      <Button to="/explore" className="self-start">
        Explore Tenali
      </Button>
    </Page>
  );
}
