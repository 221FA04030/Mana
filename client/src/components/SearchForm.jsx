import { useNavigate, useSearchParams } from 'react-router-dom';
import { Icon } from './Icon.jsx';

const LOOKS = {
  hero: {
    form: 'h-14 rounded-xl bg-surface pr-1.5 pl-4 shadow-lg sm:h-15',
    input: 'text-[16px]',
    button: 'h-11 rounded-lg px-4 sm:h-12 sm:px-6',
  },
  bar: {
    form: 'h-11 rounded-lg border border-border bg-surface pr-1 pl-3 focus-within:border-leaf',
    input: 'text-[16px] lg:text-[14px]',
    button: 'h-9 rounded-md px-3 lg:sr-only',
  },
};

/** The site's search box: large inside Home's hero, slim in the header everywhere else. */
export function SearchForm({ look = 'bar', id, className = '' }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const current = params.get('q') ?? '';
  const style = LOOKS[look];

  function submit(event) {
    event.preventDefault();
    const q = new FormData(event.currentTarget).get('q').trim();
    if (q) navigate(`/search?q=${encodeURIComponent(q)}`);
  }

  return (
    <form
      role="search"
      onSubmit={submit}
      className={`flex items-center gap-2.5 text-ink focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-leaf ${style.form} ${className}`}
    >
      <Icon name="search" size={22} className="text-brand-green" />
      {/* Keyed by the address, so Back and Forward refill the box. */}
      <input
        key={current}
        id={id}
        name="q"
        type="search"
        enterKeyHint="search"
        maxLength={80}
        defaultValue={current}
        placeholder="Search restaurants, shops, services and more..."
        aria-label="Search Tenali"
        className={`h-full w-full min-w-0 bg-transparent text-ellipsis outline-none placeholder:text-ink-muted ${style.input}`}
      />
      <button
        type="submit"
        className={`shrink-0 bg-brand-green text-[14px] font-bold text-surface hover:bg-brand-green-dark ${style.button}`}
      >
        Search
      </button>
    </form>
  );
}
