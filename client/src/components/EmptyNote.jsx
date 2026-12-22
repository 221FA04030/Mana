/** A part of a page with nothing in it yet. A whole empty page uses StateCard. */
export const EmptyNote = ({ children }) => (
  <p className="rounded-card border border-dashed border-border bg-surface-soft px-4 py-5 text-center text-small text-ink-muted">
    {children}
  </p>
);
