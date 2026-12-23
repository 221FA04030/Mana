import { Link } from 'react-router-dom';
import { Spinner } from './Spinner.jsx';

const VARIANTS = {
  primary: 'bg-brand-green text-surface hover:bg-brand-green-dark',
  quiet: 'border border-border bg-surface text-ink hover:bg-surface-soft',
  /** A quiet button that is switched on, like Saved. */
  chosen: 'border border-border bg-surface text-coral-red hover:bg-surface-soft',
  soft: 'bg-tile-green text-brand-green-dark hover:bg-mint-hero',
  /** On a dark photograph. */
  bright: 'bg-lime-banner text-brand-green-deep hover:bg-mint-hero',
  danger: 'bg-coral-red text-surface hover:bg-coral-deep',
  text: 'text-ink-muted hover:text-ink',
  dangerText: 'text-coral-deep hover:underline',
  /** Profile: beside each other at the end of the page, and on its picture. */
  outline: 'border border-brand-green bg-surface text-brand-green hover:bg-tile-green',
  dangerSoft: 'bg-coral-flash text-coral-deep hover:bg-tile-red',
  onPhoto: 'bg-surface text-brand-green shadow-card hover:bg-tile-green',
  /** Sign-in pages: the main action, and the way to the other page. */
  leaf: 'bg-linear-to-b from-leaf to-leaf-deep text-surface shadow-leaf hover:brightness-110 active:translate-y-px active:brightness-95',
  leafQuiet: 'border border-leaf bg-tile-green text-leaf-deep hover:bg-mint-top active:translate-y-px',
};
const SIZES = {
  sm: 'rounded-full px-3 py-1.5 text-small',
  md: 'rounded-full px-4 py-2 text-body',
  lg: 'rounded-full h-control px-4 text-body',
  /** The one thing a service provider's page is for: Call Now. */
  call: 'rounded-full h-control-lg w-full px-6 text-title shadow-leaf',
  /** Sign-in pages, beside `lg` fields. */
  xl: 'rounded-card h-control-lg px-5 text-input',
};

/**
 * Every button, and every link that looks like one: `to` for a page here, `href` for anywhere else.
 * `isBusy` shows that its work is under way and stops a second press.
 */
export function Button({ variant = 'primary', size = 'md', className = '', isBusy = false, ...rest }) {
  const look = `inline-flex items-center justify-center gap-1.5 text-center font-bold transition ${isBusy ? '' : 'disabled:opacity-60'} ${VARIANTS[variant]} ${SIZES[size]} ${className}`;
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
 * stands on its own the height of a button to tap, on touch-sized screens. `isLeaf` is for the sign-in pages.
 */
export const TextLink = ({ isTall = false, isLeaf = false, ...props }) => (
  <Link
    className={`font-bold ${isLeaf ? 'text-leaf underline underline-offset-4 hover:text-leaf-deep' : 'text-brand-green hover:underline'} ${isTall ? 'max-lg:inline-flex max-lg:min-h-control max-lg:items-center' : ''}`}
    {...props}
  />
);
