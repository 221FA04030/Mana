const SIZES = { md: 'text-headline', lg: 'text-welcome' };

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
