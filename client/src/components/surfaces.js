/** Something published or a thing to open. Inside a CardLink it answers the pointer. */
export const cardClass =
  'rounded-card border border-border bg-surface shadow-card transition-colors group-hover:border-border-strong';
/** The card chosen from a few. */
export const chosenCardClass =
  'rounded-card border border-brand-green bg-tile-green shadow-card transition-colors';
/** Tools and notes that belong to the page itself. */
export const toolsClass = 'flex flex-col gap-2 rounded-card bg-surface-soft p-3';

/** The column patterns lists of cards use. */
export const CARD_GRID = 'grid gap-3 sm:grid-cols-2 lg:grid-cols-3';
export const WIDE_GRID = 'grid gap-3 md:grid-cols-2';
export const COMPACT_GRID = 'grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4';
