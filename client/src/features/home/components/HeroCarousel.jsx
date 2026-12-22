import { useCallback, useEffect, useRef, useState } from 'react';
import { Icon } from '../../../components/Icon.jsx';
import { SitePhoto } from '../../../components/SitePhoto.jsx';
import { HERO_SLIDES } from './heroSlides.js';

const EVERY_MS = 5000;
const RESUME_AFTER_MS = 6000;
const SETTLED_AFTER_MS = 120;
const COUNT = HERO_SLIDES.length;

const prefersStill = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

function Slide({ slide, isMain, ...rest }) {
  return (
    <div className="relative h-full w-full shrink-0 snap-start snap-always" {...rest}>
      <SitePhoto
        name={slide.photo}
        isMain={isMain}
        sizes="(min-width: 64rem) 62rem, calc(100vw - 2rem)"
        className="h-full w-full"
      />
      <div className="absolute inset-0 flex flex-col justify-end bg-linear-to-t from-ink/85 via-ink/25 to-transparent p-4 pr-18 pb-9">
        <p className="text-headline leading-tight font-extrabold text-surface">{slide.title}</p>
        <p className="mt-0.5 text-small font-medium text-surface">{slide.text}</p>
      </div>
    </div>
  );
}

/**
 * Photographs of Tenali that change by themselves. The strip is the browser's own sideways scrolling, so a
 * finger moves it as it moves everything else on the phone. A copy of the first slide follows the last:
 * once the strip rests there it is put back to the start unseen, and the round has no jump.
 */
export function HeroCarousel() {
  const strip = useRef(null);
  const settle = useRef(null);
  const resume = useRef(null);
  const touching = useRef(false);
  const [current, setCurrent] = useState(0);
  const [isPlaying, setPlaying] = useState(() => !prefersStill());
  const [isHeld, setHeld] = useState(false); // someone is touching, pointing at or reading it
  const isRunning = isPlaying && !isHeld;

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
    if (el && !touching.current && el.scrollLeft >= COUNT * el.clientWidth - 1)
      el.scrollTo({ left: 0, behavior: 'instant' });
  }, []);

  function onScroll() {
    const el = strip.current;
    if (el.clientWidth) setCurrent(Math.round(el.scrollLeft / el.clientWidth) % COUNT);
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
      aria-label="Around Tenali"
      className="relative mx-4 aspect-hero overflow-hidden rounded-card bg-tile-gray shadow-card md:aspect-hero-wide"
      onPointerEnter={(e) => e.pointerType === 'mouse' && hold()}
      onPointerLeave={(e) => e.pointerType === 'mouse' && letGo(0)}
    >
      <div
        ref={strip}
        role="group"
        aria-label="Photos"
        tabIndex={0}
        onScroll={onScroll}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
        onKeyDown={hold}
        onBlur={() => letGo(0)}
        className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain -outline-offset-2"
      >
        {HERO_SLIDES.map((slide, i) => (
          <Slide
            key={slide.photo}
            slide={slide}
            isMain={i === 0}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${COUNT}`}
          />
        ))}
        <Slide slide={HERO_SLIDES[0]} inert aria-hidden="true" />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute bottom-4 left-4 flex gap-1.5">
        {HERO_SLIDES.map(({ photo }, i) => (
          <span
            key={photo}
            data-current={i === current}
            className={`h-1.5 rounded-full transition-all duration-300 ${i === current ? 'w-6 bg-surface' : 'w-1.5 bg-surface/60'}`}
          />
        ))}
      </div>
      <button
        type="button"
        aria-label={isPlaying ? 'Pause slides' : 'Play slides'}
        onClick={() => setPlaying(!isPlaying)}
        className="absolute right-3 bottom-3 inline-flex h-control w-control items-center justify-center rounded-full bg-surface/25 text-surface backdrop-blur-sm transition active:scale-95"
      >
        <Icon name={isPlaying ? 'pause' : 'play_arrow'} size={22} />
      </button>
    </section>
  );
}
