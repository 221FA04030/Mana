/** The one h1 of a page. */
export const PageHeading = ({ children }) => (
  <h1 className="min-w-0 text-headline leading-tight font-extrabold text-balance break-words">{children}</h1>
);

/** An h2: a part of a page, or a dialog's title. */
export const SectionHeading = ({ id, children }) => (
  <h2 id={id} className="text-title leading-tight font-extrabold">
    {children}
  </h2>
);
