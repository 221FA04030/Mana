import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { formatEventTime, joinParts } from '../../../lib/format.js';
import { useHero } from '../useHero.js';
import { HomePicture } from './HomePicture.jsx';
import { localityName } from '../../../config/localities.js';
import { fromServer, t } from '../../../i18n/t.js';

const EVERY_MS = 5000;
const RESUME_AFTER_MS = 6000;
const SETTLED_AFTER_MS = 120;

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const TYPES = {
  event: {
    get label() {
      return t('common.event2');
    },
    page: '/events/',
    icon: 'celebration',
    tile: 'amber',
  },
  offer: {
    get label() {
      return t('common.offer');
    },
    page: '/offers/',
    icon: 'sell',
    tile: 'green',
  },
  ad: {
    get label() {
      return t('common.ad');
    },
    page: '/offers/',
    icon: 'campaign',
    tile: 'blue',
  },
};
const FRAME = 'aspect-hero overflow-hidden rounded-panel bg-tile-green shadow-card md:aspect-hero-wide';
const SHADE =
  'absolute inset-0 flex flex-col justify-end bg-linear-to-t from-scrim/85 via-scrim/40 to-transparent p-4 md:p-8';
const SIDE_SHADE =
  'absolute inset-0 flex flex-col items-start justify-center bg-linear-to-r from-forest/90 via-forest/50 via-45% to-transparent to-75% px-5 text-on-color md:px-12';
const PILL =
  'mt-2.5 inline-flex max-w-full items-center gap-1 self-start rounded-full bg-lime-banner px-3.5 py-1.5 text-small font-bold text-on-lime md:mt-5 md:px-5 md:py-2.5 md:text-reading';

/** The two that follow the first when nobody has anything to promote: photographs of the town itself. */
const AROUND_TOWN = [
  {
    id: 'market',
    to: '/marketplace',
    get title() {
      return t('home.buyAndSellNearby');
    },
    get text() {
      return t('home.mahatmaGandhiMarketTenali');
    },
    get cta() {
      return t('common.buyAndSell');
    },
  },
  {
    id: 'meals',
    to: '/restaurants',
    get title() {
      return t('home.eatLikeALocal');
    },
    get text() {
      return t('home.anAndhraMealOnA');
    },
    get cta() {
      return t('home.findFood');
    },
  },
];

const DiscoverTenali = (rest) => (
  <div className="relative h-full w-full shrink-0 snap-start snap-always" {...rest}>
    <Link to="/explore" draggable={false} className="block h-full rounded-panel -outline-offset-4">
      <HomePicture
        name="tenali-hero"
        isMain
        className="h-full w-full object-cover object-right md:object-right-top"
      />
      <span className={SIDE_SHADE}>
        <span className="font-serif text-hero leading-tight font-bold">{t('navigation.discover')}</span>
        <span className="font-serif text-hero-name leading-none font-bold text-lime-banner italic">
          {localityName('Tenali')}
        </span>
        <span className="mt-2 text-caption font-semibold xs:text-small md:text-lead">
          {t('home.foodShopsRentalsEvents')}
        </span>
        <span className={PILL}>
          {t('home.exploreNow')}
          <Icon name="arrow_forward" size={16} />
        </span>
      </span>
    </Link>
  </div>
);

function Slide({ slide, ...rest }) {
  const { label, page, icon, tile } = TYPES[slide.type] ?? {};
  const text = joinParts(slide.startsAt && formatEventTime(slide.startsAt), slide.text);
  return (
    <div className="relative h-full w-full shrink-0 snap-start snap-always" {...rest}>
      <Link
        to={slide.to ?? page + slide.id}
        draggable={false}
        className="block h-full rounded-panel -outline-offset-4"
      >
        {label ? (
          <Photo src={slide.imageUrl} icon={icon} tile={tile} className="h-full w-full" />
        ) : (
          <SitePhoto
            name={slide.id}
            alt=""
            sizes="(min-width: 64rem) 62rem, calc(100vw - 2rem)"
            className="h-full w-full"
          />
        )}
        <span className={SHADE}>
          {label && (
            <span className="absolute top-3 left-3">
              <Badge tone="leaf">{label}</Badge>
            </span>
          )}
          <span className="line-clamp-1 text-headline leading-tight font-extrabold break-words text-on-color xs:line-clamp-2">
            {slide.title}
          </span>
          <span className="mt-0.5 line-clamp-1 text-small font-medium text-on-color">{text}</span>
          <span className={PILL}>
            <span className="truncate">{fromServer(slide.cta)}</span>
            <Icon name="arrow_forward" size={16} />
          </span>
        </span>
      </Link>
    </div>
  );
}

/** Home's hero: Tenali first, then approved events, offers and advertisements as the server orders them. */
export function HeroCarousel() {
  const { data, isPending } = useHero();
  if (isPending) return <Slides slides={[]} />;
  return <Slides slides={data?.length ? data : AROUND_TOWN} />;
}

/**
 * Slides that change by themselves. The strip is the browser's own sideways scrolling, so a
 * finger moves it as it moves everything else on the phone. A copy of the first slide follows the last:
 * once the strip rests there it is put back to the start unseen, and the round has no jump.
 */
function Slides({ slides }) {
  const count = slides.length + 1;
  const hasMany = count > 1;
  const strip = useRef(null);
  const settle = useRef(null);
  const resume = useRef(null);
  const touching = useRef(false);
  const [current, setCurrent] = useState(0);
  const [isPlaying, setPlaying] = useState(() => !prefersStill());
  const [isHeld, setHeld] = useState(false); // someone is touching, pointing at or reading it
  const isRunning = hasMany && isPlaying && !isHeld;

  useEffect(
    () => () => {
      clearTimeout(settle.current);
      clearTimeout(resume.current);
    },
    [],
  );

  useEffect(() => {
    if (!isRunning) return undefined;
    // Repeats until the slide changes (`current` then starts it afresh), so a turn missed while hidden is not the end.
    const timer = setInterval(() => {
      const el = strip.current;
      const isOutOfSight = document.hidden || el.getBoundingClientRect().bottom <= 0;
      if (isOutOfSight || !el.clientWidth) return;
      const next = Math.round(el.scrollLeft / el.clientWidth) + 1;
      el.scrollTo({ left: next * el.clientWidth, behavior: prefersStill() ? 'instant' : 'smooth' });
    }, EVERY_MS);
    return () => clearInterval(timer);
  }, [isRunning, current]);

  const backToStart = useCallback(() => {
    const el = strip.current;
    if (el && !touching.current && el.scrollLeft >= count * el.clientWidth - 1)
      el.scrollTo({ left: 0, behavior: 'instant' });
  }, [count]);

  function onScroll() {
    const el = strip.current;
    if (el.clientWidth) setCurrent(Math.round(el.scrollLeft / el.clientWidth) % count);
    clearTimeout(settle.current);
    settle.current = setTimeout(backToStart, SETTLED_AFTER_MS);
  }

  function hold() {
    clearTimeout(resume.current);
    setHeld(true);
  }
  function letGo(after) {
    clearTimeout(resume.current);
    resume.current = setTimeout(() => setHeld(false), after);
  }
  function onTouchStart() {
    touching.current = true;
    hold();
  }
  function onTouchEnd() {
    touching.current = false;
    clearTimeout(settle.current);
    settle.current = setTimeout(backToStart, SETTLED_AFTER_MS);
    letGo(RESUME_AFTER_MS);
  }

  const place = (n) => ({
    role: 'group',
    'aria-roledescription': 'slide',
    'aria-label': t('home.nOfCount', { n, count }),
  });

  return (
    <section
      aria-roledescription="carousel"
      aria-label={t('home.eventsAndPromotions')}
      className="flex flex-col gap-2 px-4"
      onPointerEnter={(e) => e.pointerType === 'mouse' && hold()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && letGo(0)}
    >
      <div className={FRAME}>
        <div
          ref={strip}
          role="group"
          aria-label={t('home.slides')}
          tabIndex={0}
          onScroll={onScroll}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
          onTouchCancel={onTouchEnd}
          onKeyDown={hold}
          onFocus={hold}
          onBlur={() => letGo(0)}
          className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-panel -outline-offset-2"
        >
          <DiscoverTenali {...place(1)} />
          {slides.map((slide, i) => (
            <Slide key={slide.id} slide={slide} {...place(i + 2)} />
          ))}
          {hasMany && <DiscoverTenali inert aria-hidden="true" />}
        </div>
      </div>
      <div className="relative flex h-4 items-center justify-center gap-1.5">
        {hasMany && (
          <>
            {[{ id: 'tenali' }, ...slides].map(({ id }, i) => (
              <span
                key={id}
                aria-hidden="true"
                data-current={i === current}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'w-6 bg-brand-green' : 'w-3 bg-border-strong'}`}
              />
            ))}
            <button
              type="button"
              aria-label={isPlaying ? t('home.pauseSlides') : t('home.playSlides')}
              onClick={() => setPlaying(!isPlaying)}
              className="absolute right-0 inline-flex h-control w-control items-center justify-center rounded-full text-brand-green-dark transition active:scale-95"
            >
              <Icon name={isPlaying ? 'pause' : 'play_arrow'} size={20} />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
