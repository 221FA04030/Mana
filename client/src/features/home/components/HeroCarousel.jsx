import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Icon } from '../../../components/Icon.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { formatEventTime, joinParts } from '../../../lib/format.js';
import { useHero } from '../useHero.js';
import { bannerFrame, bannerWords } from './banner.js';

const EVERY_MS = 5000;
const RESUME_AFTER_MS = 6000;
const SETTLED_AFTER_MS = 120;

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const TYPES = {
  event: { label: 'Event', page: '/events/', icon: 'celebration', tile: 'amber' },
  offer: { label: 'Offer', page: '/offers/', icon: 'sell', tile: 'green' },
  ad: { label: 'Ad', page: '/offers/', icon: 'campaign', tile: 'blue' },
};

/** Shown only while there is nothing to promote, or when it cannot be loaded. */
const GandhiChowk = () => (
  <section aria-label="Around Tenali" className={bannerFrame}>
    <SitePhoto
      name="gandhi-chowk"
      isMain
      sizes="(min-width: 64rem) 62rem, calc(100vw - 2rem)"
      className="h-full w-full"
    />
    <div className={`${bannerWords} justify-end`}>
      <p className="text-headline leading-tight font-extrabold">Gandhi Chowk</p>
      <p className="mt-0.5 text-small font-medium text-mint-top">Shops and traffic around the statues</p>
    </div>
  </section>
);

function Slide({ slide, isMain, isOnly, ...rest }) {
  const { label, page, icon, tile } = TYPES[slide.type];
  const text = joinParts(slide.startsAt && formatEventTime(slide.startsAt), slide.text);
  return (
    <div className="relative h-full w-full shrink-0 snap-start snap-always" {...rest}>
      <Link to={page + slide.id} draggable={false} className="block h-full -outline-offset-4">
        {/* The words keep the green third; the picture has the rest, so a poster is not written over. */}
        <Photo
          src={slide.imageUrl}
          icon={icon}
          tile={tile}
          isMain={isMain}
          className="ml-auto h-full w-3/4"
        />
        <span className={`${bannerWords} justify-end ${isOnly ? '' : 'pb-8 md:pb-8'}`}>
          <span className="absolute top-3 left-4 md:left-8">
            <Badge tone="lime" caps>
              {label}
            </Badge>
          </span>
          <span className="line-clamp-1 w-3/5 text-headline leading-tight font-extrabold break-words xs:line-clamp-2">
            {slide.title}
          </span>
          <span className="mt-0.5 line-clamp-1 w-3/5 text-small font-medium text-mint-top">{text}</span>
          <span className="mt-2 max-w-3/5 self-start truncate rounded-full bg-lime-banner px-3 py-1 text-small font-bold text-forest">
            {slide.cta}
          </span>
        </span>
      </Link>
    </div>
  );
}

/** Home's hero: approved events, offers and advertisements, as the server orders them. */
export function HeroCarousel() {
  const { data, isPending } = useHero();
  if (isPending) return <div aria-hidden="true" className={bannerFrame} />;
  if (!data?.length) return <GandhiChowk />;
  // Different slides start afresh; the same ones, loaded again, stay where they are.
  return <Slides key={data.map(({ id }) => id).join()} slides={data} />;
}

/**
 * Slides that change by themselves. The strip is the browser's own sideways scrolling, so a
 * finger moves it as it moves everything else on the phone. A copy of the first slide follows the last:
 * once the strip rests there it is put back to the start unseen, and the round has no jump.
 */
function Slides({ slides }) {
  const count = slides.length;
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

  return (
    <section
      aria-roledescription="carousel"
      aria-label="Events and promotions"
      className={bannerFrame}
      onPointerEnter={(e) => e.pointerType === 'mouse' && hold()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && letGo(0)}
    >
      <div
        ref={strip}
        role="group"
        aria-label="Slides"
        tabIndex={0}
        onScroll={onScroll}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onKeyDown={hold}
        onFocus={hold}
        onBlur={() => letGo(0)}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain -outline-offset-2"
      >
        {slides.map((slide, i) => (
          <Slide
            key={slide.id}
            slide={slide}
            isMain={i === 0}
            isOnly={!hasMany}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          />
        ))}
        {hasMany && <Slide slide={slides[0]} inert aria-hidden="true" />}
      </div>
      {hasMany && (
        <>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-4 flex gap-1.5 md:left-8"
          >
            {slides.map(({ id }, i) => (
              <span
                key={id}
                data-current={i === current}
                className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'w-6 bg-surface' : 'w-1.5 bg-surface/60'}`}
              />
            ))}
          </div>
          <button
            type="button"
            aria-label={isPlaying ? 'Pause slides' : 'Play slides'}
            onClick={() => setPlaying(!isPlaying)}
            className="absolute right-3 bottom-3 inline-flex h-control w-control items-center justify-center rounded-full bg-forest/60 text-surface backdrop-blur-sm transition active:scale-95"
          >
            <Icon name={isPlaying ? 'pause' : 'play_arrow'} size={22} />
          </button>
        </>
      )}
    </section>
  );
}
