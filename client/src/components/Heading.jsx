const SIZES = { md: 'text-headline', lg: 'text-welcome' };

/** The one h1 of a page. `lg` is for the sign-in pages, which have no header above them. */
export const PageHeading = ({ size = 'md', children }) => (
  <h1 className={`min-w-0 ${SIZES[size]} leading-tight font-extrabold text-balance break-words`}>
    {children}
  </h1>
);

const SECTION_SIZES = { md: 'text-title', lg: 'text-welcome' };

/** An h2: a part of a page, or a dialog's title. `lg` is for the words on a banner. */
export const SectionHeading = ({ id, size = 'md', children }) => (
  <h2 id={id} className={`${SECTION_SIZES[size]} leading-tight font-extrabold`}>
    {children}
  </h2>
);
