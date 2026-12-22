const SIZES = { sm: 'h-4 w-4 border-2', md: 'h-6 w-6 border-3 text-brand-green' };

/** Something is under way. Decorative: the words beside it say what. `sm` takes the colour of its text. */
export const Spinner = ({ size = 'md' }) => (
  <span
    aria-hidden="true"
    className={`shrink-0 rounded-full border-current/25 border-t-current motion-safe:animate-spin ${SIZES[size]}`}
  />
);
