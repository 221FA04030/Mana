import { SectionHeading } from './Heading.jsx';

const WIDTHS = { full: '', reading: 'mx-auto w-full max-w-reading' };

/** The frame of every page inside the main layout: its side margins and the space between its parts. */
export const Page = ({ width = 'full', children }) => (
  <div className={`flex flex-col gap-4 px-4 ${WIDTHS[width]}`}>{children}</div>
);

/** One item's page: its photos beside its details, stacked on phones. */
export const DetailLayout = ({ media, children }) => (
  <article className="grid gap-5 md:grid-cols-2 md:gap-8">
    <div className="min-w-0 md:sticky md:top-32 md:self-start">{media}</div>
    <div className="flex min-w-0 flex-col gap-4">{children}</div>
  </article>
);

/** A titled part of an item's page. */
export const Part = ({ title, children }) => (
  <section className="flex flex-col gap-2.5">
    <SectionHeading>{title}</SectionHeading>
    {children}
  </section>
);

/** What someone wrote, with their own line breaks. */
export const Description = ({ children }) =>
  children ? (
    <p className="max-w-prose text-reading leading-relaxed break-words whitespace-pre-line">{children}</p>
  ) : null;
