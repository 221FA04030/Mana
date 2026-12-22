const LETTER = { fill: 'none', strokeWidth: 10.5, strokeLinejoin: 'round', strokeLinecap: 'round' };

/** The round MT mark: a white M, a lime T growing two leaves. */
export const MtLogo = ({ className = '' }) => (
  <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="mt-ring" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="var(--color-leaf-lime)" />
        <stop offset="1" stopColor="var(--color-leaf)" />
      </linearGradient>
      <radialGradient id="mt-disc" cx=".4" cy=".3" r=".8">
        <stop stopColor="var(--color-leaf-deep)" />
        <stop offset="1" stopColor="var(--color-leaf-night)" />
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="60" fill="url(#mt-ring)" />
    <circle cx="60" cy="60" r="55.5" className="fill-surface" />
    <circle cx="60" cy="60" r="52.5" fill="url(#mt-disc)" />
    <g transform="translate(15.5 0) skewX(-13)">
      <path d="M68 47H93M80.5 47V79" {...LETTER} className="stroke-leaf-lime" />
      <path d="M29 79V47L43.5 67L58 47V79" {...LETTER} className="stroke-surface" />
    </g>
    <g className="fill-leaf-lime">
      <path d="M83 40C72 38 68 31 69 24C78 24 84 30 83 40z" />
      <path d="M84 40C84 29 91 22 102 22C103 32 96 40 84 40z" />
    </g>
  </svg>
);

const Wordmark = () => (
  <svg viewBox="0 0 215 46" role="img" aria-label="ManaTenali" className="auth-wordmark">
    <text x="107.5" y="37" textAnchor="middle" fontSize="40" fontWeight="800" letterSpacing="-1.2">
      <tspan className="fill-leaf-deep">Mana</tspan>
      <tspan className="fill-leaf-fresh">Tenali</tspan>
    </text>
  </svg>
);

const WORDS = ['Discover', 'Connect', 'Shop', 'Explore Tenali'];

export const AuthBranding = () => (
  <div className="relative z-10 flex flex-col items-center px-4 pt-6 lg:pt-10">
    <MtLogo className="auth-logo" />
    <Wordmark />
    <p className="mt-1 flex items-center gap-1.5 text-small font-semibold whitespace-nowrap xs:text-body lg:text-lead">
      {WORDS.map((word, i) => (
        <span key={word} className="flex items-center gap-1.5">
          {i > 0 && <span aria-hidden="true" className="h-1 w-1 rounded-full bg-leaf" />}
          {word}
        </span>
      ))}
    </p>
  </div>
);
