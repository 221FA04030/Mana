const TONES = {
  plain: 'border border-border bg-surface text-ink',
  gold: 'border border-border bg-surface text-gold-ink',
  solid: 'bg-brand-green text-surface',
  green: 'bg-tile-green text-brand-green-dark',
  blue: 'bg-tile-blue text-ink',
  amber: 'bg-tile-amber text-gold-ink',
  red: 'bg-coral-flash text-coral-deep',
  gray: 'bg-tile-gray text-ink',
  /** On a photo. */
  leaf: 'bg-surface text-brand-green-dark shadow-card',
  dark: 'bg-ink/75 text-surface',
};

/** A short label on a card or photo. `caps` is for what kind of thing it is, not for its state. */
export const Badge = ({ tone = 'plain', caps = false, children }) => (
  <span
    className={`inline-block rounded-full px-2 py-0.5 text-micro font-bold ${caps ? 'uppercase' : ''} ${TONES[tone]}`}
  >
    {children}
  </span>
);
