const OPTIONAL = / ?\(optional\)|, optional(?=\))/;

/** A form label's words, with a star when it must be answered. "Menu (optional)" shows a quiet (Optional) instead. */
export const AskLabel = ({ children }) => (
  <>
    {children.replace(OPTIONAL, '')}{' '}
    {OPTIONAL.test(children) ? (
      <span className="font-normal text-ink-muted">(Optional)</span>
    ) : (
      <span className="text-coral-red">*</span>
    )}
  </>
);
