import { Link } from 'react-router-dom';
import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-brand-green text-surface hover:bg-brand-green-dark',
  quiet: 'border border-border bg-surface text-ink hover:bg-surface-soft',
  /** A quiet button that is switched on, like Saved. */
  chosen: 'border border-border bg-surface text-coral-red hover:bg-surface-soft',
  soft: 'bg-tile-green text-brand-green-dark hover:bg-mint-hero',
  danger: 'bg-coral-red text-surface hover:bg-coral-deep',
  /** On a forest ground or a darkened photo. */
  lime: 'bg-lime-banner text-forest hover:bg-mint-hero',
  text: 'text-ink-muted hover:text-ink',
};
const SIZES = {
  sm: 'px-3 py-1.5 text-small',
  md: 'px-4 py-2 text-body',
  lg: 'h-control px-4 text-body',
  /** Sign-in pages, beside `lg` fields. */
  xl: 'h-control-lg px-5 text-input',
};

/**
 * Every button, and every link that looks like one: `to` for a page here, `href` for anywhere else.
 * `isBusy` shows that its work is under way and stops a second press.
 */
export function Button({ variant = 'primary', size = 'md', className = '', isBusy = false, ...rest }) {
  const look = `inline-flex items-center justify-center gap-1.5 rounded-full text-center font-bold transition-colors ${isBusy ? '' : 'disabled:opacity-60'} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
  if (rest.to) return <Link className={look} {...rest} />;
  if (rest.href) return <a className={look} {...rest} />;
  if (!isBusy) return <button type="button" className={look} {...rest} />;
  return (
    <button type="button" className={look} {...rest} disabled aria-busy="true">
      <Spinner size="sm" />
      {rest.children}
    </button>
  );
}

/**
 * A link in running text or beside a heading. Its size comes from the text around it. `isTall` gives a link that
 * stands on its own the height of a button to tap, on touch-sized screens.
 */
export const TextLink = ({ isTall = false, ...props }) => (
  <Link
    className={`font-bold text-brand-green hover:underline ${isTall ? 'max-lg:inline-flex max-lg:min-h-control max-lg:items-center' : ''}`}
    {...props}
  />
);
