/** A full shopping bag, beside Buy & Sell's heading. */
export const BagArt = () => (
  <svg viewBox="0 0 96 96" aria-hidden="true" className="h-20 w-20 shrink-0">
    <ellipse cx="48" cy="88" rx="34" ry="5" className="fill-mint-hero" />
    <path
      d="M35 34V24a13 13 0 0 1 26 0v10"
      fill="none"
      strokeWidth="4"
      strokeLinecap="round"
      className="stroke-warning"
    />
    <path d="M18 32H72L78 86H12z" className="fill-brand-green" />
    <path d="M72 32L84 38L88 82L78 86z" className="fill-brand-green-dark" />
    <path d="M18 32H72L73 41H17z" className="fill-leaf-lime" />
    <path
      d="M31 40V28a13 13 0 0 1 26 0v12"
      fill="none"
      strokeWidth="4"
      strokeLinecap="round"
      className="stroke-warning"
    />
    <path
      d="M34 68Q34 54 56 52Q56 70 40 71M34 77Q37 66 47 60"
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="stroke-tile-green"
    />
  </svg>
);

/** An open box ready to be filled, beside the form's heading. */
export const ParcelArt = () => (
  <svg viewBox="0 0 112 88" aria-hidden="true" className="h-20 w-24 shrink-0">
    <ellipse cx="56" cy="82" rx="42" ry="5" className="fill-mint-hero" />
    <path d="M20 32L56 20L92 32L56 46z" className="fill-gold-ink" />
    <path d="M20 32L56 46V82L20 68z" className="fill-warning" />
    <path d="M92 32L56 46V82L92 68z" className="fill-warning" />
    <path d="M92 32L56 46V82L92 68z" className="fill-gold-ink/20" />
    <path d="M20 32L8 42L44 56L56 46z" className="fill-tile-amber" />
    <path d="M92 32L104 42L68 56L56 46z" className="fill-tile-amber" />
    <path d="M20 32L10 20L46 8L56 20z" className="fill-tile-amber" />
    <path d="M92 32L102 20L66 8L56 20z" className="fill-tile-amber" />
    <path
      d="M20 32L8 42L44 56L56 46L68 56L104 42L92 32M20 32L10 20L46 8L56 20L66 8L102 20L92 32"
      fill="none"
      strokeWidth="1.5"
      strokeLinejoin="round"
      className="stroke-warning"
    />
  </svg>
);
