import { Link } from 'react-router-dom';

const LINKS = [
  ['/explore', 'All categories'],
  ['/places/new', 'Add your business'],
  ['/events/new', 'Add an event'],
  ['/photo-credits', 'Photo credits'],
];

export const Footer = () => (
  <footer className="border-t border-border bg-surface pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
    <div className="wrap flex flex-col gap-4 py-8 sm:flex-row sm:items-center sm:justify-between">
      <p className="font-display text-[17px] font-semibold text-brand-green">
        Mana Tenali{' '}
        <span lang="te" className="ml-1 font-normal text-ink-muted">
          మన తెనాలి
        </span>
      </p>
      <nav aria-label="Footer">
        <ul className="flex flex-wrap gap-x-6 text-[14px]">
          {LINKS.map(([to, label]) => (
            <li key={to}>
              <Link to={to} className="inline-block py-2 text-ink-muted hover:text-brand-green">
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  </footer>
);
