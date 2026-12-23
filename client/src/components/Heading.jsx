const SIZES = { md: 'text-headline', lg: 'text-welcome' };

/** The green bar beside Profile's headings. */
export const HeadingMark = () => (
  <span
    aria-hidden="true"
    className="h-6 w-1.5 shrink-0 rounded-full bg-linear-to-b from-brand-green from-60% to-brand-green-dark"
  />
);

/** The one h1 of a page. `lg` is for the sign-in pages and a service provider's name, which have no header above them. */
export const PageHeading = ({ size = 'md', children }) => (
  <h1 className={`min-w-0 ${SIZES[size]} leading-tight font-extrabold text-balance break-words`}>
    {children}
  </h1>
);

/** An h2: a part of a page, or a dialog's title. */
export const SectionHeading = ({ id, children }) => (
  <h2 id={id} className="text-title leading-tight font-extrabold">
    {children}
  </h2>
);
