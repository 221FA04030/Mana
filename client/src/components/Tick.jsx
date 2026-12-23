const SIZES = { md: ['h-24 w-24', 'h-20 w-20'], lg: ['h-32 w-32', 'h-28 w-28'] };

/** The green tick for something that worked: the circle springs in, the tick is drawn, and a glow spreads. */
export const Tick = ({ size = 'lg' }) => (
  <span className={`relative inline-flex items-center justify-center ${SIZES[size][0]}`}>
    <span className="absolute inset-0 rounded-full bg-brand-green/20 motion-safe:animate-halo" />
    <svg
      viewBox="0 0 120 120"
      aria-hidden="true"
      className={`relative motion-safe:animate-pop ${SIZES[size][1]}`}
    >
      <circle cx="60" cy="60" r="60" className="fill-brand-green" />
      <path
        d="M34 62L52 80L87 43"
        pathLength="1"
        fill="none"
        strokeWidth="10"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-surface tick-line motion-safe:animate-draw"
      />
    </svg>
  </span>
);
