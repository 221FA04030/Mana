import { Link } from 'react-router-dom';

const VARIANTS = {
  primary: 'bg-brand-green text-surface hover:bg-brand-green-dark',
  quiet: 'border border-border bg-surface text-ink hover:bg-surface-soft',
  /** A quiet button that is switched on, like Saved. */
  chosen: 'border border-border bg-surface text-coral-red hover:bg-surface-soft',
  soft: 'bg-tile-green text-brand-green-dark hover:bg-mint-hero',
  danger: 'bg-coral-red text-surface hover:bg-coral-deep',
  text: 'text-ink-muted hover:text-ink',
};
const SIZES = {
  sm: 'px-3 py-1.5 text-small',
  md: 'px-4 py-2 text-body',
  lg: 'h-control px-4 text-body',
};

/** Every button, and every link that looks like one: `to` for a page here, `href` for anywhere else. */
export function Button({ variant = 'primary', size = 'md', className = '', ...rest }) {
  const look = `inline-flex items-center justify-center gap-1.5 rounded-full text-center font-bold transition-colors disabled:opacity-60 ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  if (rest.to) return <Link className={look} {...rest} />;
  if (rest.href) return <a className={look} {...rest} />;
  return <button type="button" className={look} {...rest} />;
}

/** A link in running text or beside a heading. Its size comes from the text around it. */
export const TextLink = (props) => <Link className="font-bold text-brand-green hover:underline" {...props} />;
