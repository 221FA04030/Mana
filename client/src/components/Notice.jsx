const TONES = {
  warning: 'bg-tile-amber text-gold-ink',
  error: 'bg-coral-flash text-coral-deep',
  green: 'bg-tile-green text-brand-green-dark',
  neutral: 'bg-tile-gray text-ink',
};

/** One line the page has to say: a warning, a failure, or how things stand. */
export const Notice = ({ tone = 'neutral', role = 'note', children }) => (
  <p role={role} className={`rounded-control px-3 py-2 text-body font-semibold ${TONES[tone]}`}>
    {children}
  </p>
);
