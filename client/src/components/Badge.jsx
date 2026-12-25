const TONES = {
  plain: 'border border-border bg-surface text-ink',
  gold: 'border border-border bg-surface text-gold-ink',
  solid: 'bg-brand-green text-on-color',
  green: 'bg-tile-green text-brand-green-dark',
  blue: 'bg-tile-blue text-ink',
  amber: 'bg-tile-amber text-gold-ink',
  red: 'bg-coral-flash text-coral-deep',
  gray: 'bg-tile-gray text-ink',
  /** For RoleBadge alone. */
  sky: 'bg-badge-blue-soft text-badge-blue-ink',
  official: 'bg-badge-blue text-on-color',
  forest: 'bg-forest text-on-color dark:bg-forest-soft',
  /** On a photo. */
  leaf: 'bg-surface text-brand-green-dark shadow-card',
  dark: 'bg-scrim/75 text-on-color',
};

/** A short label on a card or photo. `caps` is for what kind of thing it is, not for its state; `isLarge` stands beside a price. */
export const Badge = ({ tone = 'plain', caps = false, isLarge = false, children }) => (
  <span
    className={`inline-block shrink-0 rounded-full font-bold ${isLarge ? 'px-4 py-2 text-small' : 'px-2 py-0.5 text-micro'} ${caps ? 'uppercase' : ''} ${TONES[tone]}`}
  >
    {children}
  </span>
);
