const Wheel = ({ x, y, r }) => (
  <>
    <circle cx={x} cy={y} r={r} className="fill-ink" />
    <circle cx={x} cy={y} r={r * 0.66} className="fill-surface" />
    <circle cx={x} cy={y} r={r * 0.52} className="fill-none stroke-border-strong" strokeWidth="1.5" />
    <circle cx={x} cy={y} r={r * 0.2} className="fill-ink-muted" />
  </>
);

const Bike = () => (
  <>
    <g fill="none" strokeLinecap="round" strokeLinejoin="round">
      <path d="M36 80L74 72M124 80L105 28" className="stroke-ink-muted" strokeWidth="5" />
      <path d="M82 80H60L30 88" className="stroke-ink-muted" strokeWidth="6" />
      <path d="M105 28L98 19H89M105 26L110 13" className="stroke-ink" strokeWidth="3.5" />
      <path d="M100 68A26 26 0 0 1 145 62" className="stroke-brand-green" strokeWidth="5" />
      <path d="M18 62A24 24 0 0 1 48 56" className="stroke-brand-green" strokeWidth="5" />
    </g>
    <ellipse cx="111" cy="11" rx="6" ry="4" className="fill-ink" />
    <rect x="63" y="56" width="30" height="26" rx="6" className="fill-ink" />
    <path d="M67 63H89M67 69H89M67 75H89" className="stroke-ink-muted" strokeWidth="2" />
    <path d="M44 50L76 52L70 66L52 64z" className="fill-brand-green-dark" />
    <path d="M22 40Q38 36 50 42L78 44L75 54L44 52Q30 50 22 40z" className="fill-ink" />
    <path d="M74 42Q84 27 104 33L109 48Q94 60 74 54z" className="fill-brand-green" />
    <path
      d="M80 41Q88 33 101 37"
      fill="none"
      strokeWidth="2.5"
      strokeLinecap="round"
      className="stroke-leaf-lime"
    />
    <circle cx="116" cy="38" r="8" className="fill-ink" />
    <circle cx="118" cy="38" r="5" className="fill-tile-amber" />
  </>
);

const Car = () => (
  <>
    <path
      d="M8 70Q8 54 24 51L44 47L62 26Q66 22 74 22H106Q115 22 120 28L134 47Q151 49 152 62V76Q152 83 145 83H15Q8 83 8 76z"
      className="fill-brand-green"
    />
    <path d="M54 47L68 30Q69 29 71 29H86V47zM91 29H105Q111 29 114 33L124 47H91z" className="fill-mint-hero" />
    <path d="M8 70H152V76Q152 83 145 83H15Q8 83 8 76z" className="fill-brand-green-dark" />
    <path
      d="M76 55H84M108 55H116"
      className="stroke-brand-green-dark"
      strokeWidth="2.5"
      strokeLinecap="round"
    />
    <path d="M140 53Q149 54 151 62H143Q139 60 140 53z" className="fill-tile-amber" />
    <path d="M9 58H16V65H8Q8 61 9 58z" className="fill-coral-red" />
  </>
);

/** A small drawing of what is being rented out, beside its form's heading. */
export const VehicleArt = ({ type }) => (
  <svg viewBox="0 0 160 110" aria-hidden="true" className="h-20 w-28 shrink-0">
    <ellipse cx="80" cy="101" rx="70" ry="6" className="fill-mint-hero" />
    {type === 'car' ? <Car /> : <Bike />}
    <Wheel x={type === 'car' ? 40 : 36} y={type === 'car' ? 84 : 80} r={type === 'car' ? 16 : 21} />
    <Wheel x={type === 'car' ? 119 : 124} y={type === 'car' ? 84 : 80} r={type === 'car' ? 16 : 21} />
  </svg>
);
