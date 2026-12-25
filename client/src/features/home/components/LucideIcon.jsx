/** A Lucide icon, drawn from its file. Decorative: the words beside it say what it is. */
export const LucideIcon = ({ svg, className }) => (
  <svg
    aria-hidden="true"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={`shrink-0 ${className}`}
    dangerouslySetInnerHTML={{
      __html: svg.slice(svg.indexOf('>', svg.indexOf('<svg')) + 1, svg.lastIndexOf('</svg>')),
    }}
  />
);
