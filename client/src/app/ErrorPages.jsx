import { Link } from 'react-router-dom';
import { pillButton, StateCard } from '../components/StateCard.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';

export function NotFoundPage() {
  usePageTitle('Page not found');
  const home = (
    <Link to="/" className={pillButton}>
      Go to Home
    </Link>
  );
  return (
    <div className="px-4 pt-6">
      <StateCard icon="explore" title="We couldn't find that page" action={home} />
    </div>
  );
}

export function CrashPage() {
  const reload = (
    <a href="/" className={pillButton}>
      Reload Mana Tenali
    </a>
  );
  return (
    <div className="mx-auto max-w-md px-4 pt-16">
      <StateCard role="alert" icon="cloud_off" title="Something went wrong" action={reload} />
    </div>
  );
}
