const SIZES = {
  /** On a message: it only grows into place. */
  sm: { box: 'h-10 w-10', circle: 'h-10 w-10 motion-safe:animate-settle' },
  lg: { box: 'h-32 w-32', circle: 'h-28 w-28 motion-safe:animate-pop', hasGlow: true },
};

/** The green tick for something that worked: the circle springs in, the tick is drawn, and a glow spreads. */
export function Tick({ size = 'lg' }) {
  const { box, circle, hasGlow } = SIZES[size];
  return (
    <span className={`relative inline-flex shrink-0 items-center justify-center ${box}`}>
      {hasGlow && (
        <span className="absolute inset-0 rounded-full bg-brand-green/20 motion-safe:animate-halo" />
      )}
      <svg viewBox="0 0 120 120" aria-hidden="true" className={`relative ${circle}`}>
        <circle cx="60" cy="60" r="60" className="fill-brand-green" />
        <path
          d="M34 62L52 80L87 43"
          pathLength="1"
          fill="none"
          strokeWidth="10"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="stroke-on-color tick-line motion-safe:animate-draw"
        />
      </svg>
    </span>
  );
}
