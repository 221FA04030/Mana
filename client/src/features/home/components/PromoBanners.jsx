import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { MODULES } from '../../../config/modules.js';
import { targetPath } from '../../offers/targets.js';

const PLAIN_TAG = 'border border-border bg-surface';
const TONES = {
  mint: {
    card: 'from-mint-hero to-mint-top',
    tag: 'bg-brand-green text-surface',
    title: 'text-brand-green-deep',
    text: 'text-brand-green-dark',
  },
  blue: {
    card: 'from-tile-blue to-surface',
    tag: `${PLAIN_TAG} text-ink`,
    title: 'text-ink',
    text: 'text-ink-muted',
  },
  coral: {
    card: 'from-coral-flash to-surface',
    tag: `${PLAIN_TAG} text-ink`,
    title: 'text-ink',
    text: 'text-ink-muted',
  },
  amber: {
    card: 'from-tile-amber to-surface',
    tag: `${PLAIN_TAG} text-gold-ink`,
    title: 'text-ink',
    text: 'text-ink-muted',
  },
};

/** The app's own banners: shown while promotions load and whenever there are none. */
const HOUSE_BANNERS = [
  {
    id: 'house-food',
    module: 'streetfood',
    tone: 'mint',
    tag: 'Street Food',
    title: 'Taste Tenali, stall by stall',
    subtitle: 'Local food spots in one place',
  },
  {
    id: 'house-homes',
    module: 'houses',
    tone: 'blue',
    tag: 'Rentals',
    title: 'Find your next home',
    subtitle: 'Houses, flats, rooms and hostels',
  },
  {
    id: 'house-market',
    module: 'marketplace',
    tone: 'coral',
    tag: 'Buy & Sell',
    title: 'Good things, second time round',
    subtitle: 'From people in your town',
  },
  {
    id: 'house-events',
    module: 'events',
    tone: 'amber',
    tag: 'Events',
    title: "What's on in Tenali",
    subtitle: 'Festivals, colleges and culture',
  },
];

const MIN_CARDS = 4; // enough to fill the widest layout, so the loop never shows a gap
const RESUME_AFTER_MS = 4000;

export function BannerCard({ banner }) {
  const tone = TONES[banner.tone] ?? TONES.blue;
  const module = MODULES.find((m) => m.key === banner.module) ?? MODULES[0];
  return (
    <Link
      to={targetPath(banner) ?? module.path}
      className={`flex h-[118px] w-[300px] shrink-0 items-center justify-between gap-2.5 overflow-hidden rounded-2xl border border-border bg-linear-to-r p-3.5 -outline-offset-2 sm:w-[340px] ${tone.card}`}
    >
      <span className="min-w-0 flex-1">
        <span className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${tone.tag}`}>
          {banner.tag}
        </span>
        <span className={`mt-1.5 line-clamp-2 text-[15px] leading-tight font-extrabold ${tone.title}`}>
          {banner.title}
        </span>
        <span className={`mt-1 block truncate text-[11px] font-semibold ${tone.text}`}>
          {banner.subtitle}
        </span>
      </span>
      <Photo src={banner.imageUrl} icon={module.icon} tile={module.tile} className="h-20 w-24 rounded-xl" />
    </Link>
  );
}

export function PromoBanners({ banners }) {
  const [paused, setPaused] = useState(false);
  const resumeTimer = useRef(null);
  useEffect(() => () => clearTimeout(resumeTimer.current), []);

  const source = banners.length ? banners : HOUSE_BANNERS;
  // The track is two identical halves. The first group is real; the rest repeat it for looks only.
  const perHalf = Math.ceil(MIN_CARDS / source.length);
  const copies = Array.from({ length: perHalf * 2 - 1 }, (_, n) => n);
  const cards = source.map((banner) => <BannerCard key={banner.id} banner={banner} />);

  function pauseForTouch() {
    clearTimeout(resumeTimer.current);
    setPaused(true);
    resumeTimer.current = setTimeout(() => setPaused(false), RESUME_AFTER_MS);
  }

  return (
    <section aria-label="Promotions">
      <div
        className="promo-viewport no-scrollbar overflow-x-auto px-4"
        data-paused={paused}
        onTouchStart={pauseForTouch}
        onTouchMove={pauseForTouch}
      >
        <div className="promo-track">
          <div className="flex shrink-0 gap-3 pr-3">{cards}</div>
          {copies.map((n) => (
            <div key={n} inert aria-hidden="true" className="promo-copy flex shrink-0 gap-3 pr-3">
              {cards}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
