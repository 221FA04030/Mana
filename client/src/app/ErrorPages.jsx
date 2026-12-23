import { Button } from '../components/Button.jsx';
import { Page } from '../components/Page.jsx';
import { PageTop } from '../components/PageTop.jsx';
import { StateCard } from '../components/StateCard.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';

export function NotFoundPage() {
  usePageTitle('Page not found');
  const home = <Button to="/">Go to Home</Button>;
  return (
    <Page>
      <PageTop />
      <StateCard isPage icon="explore" title="We couldn't find that page" action={home} />
    </Page>
  );
}

export function CrashPage() {
  const reload = <Button href="/">Reload Mana Tenali</Button>;
  return (
    <div className="mx-auto max-w-narrow px-4 pt-16">
      <StateCard isPage role="alert" icon="cloud_off" title="Something went wrong" action={reload} />
    </div>
  );
}
