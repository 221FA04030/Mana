import { SignedIn } from './SignedIn.jsx';
import { t } from '../../i18n/t.js';

/** Profile and the pages under it: its palette (styles/index.css) and its headings. */
export const AccountFrame = ({ children, ...page }) => (
  <div data-palette="profile">
    <SignedIn icon="person" reason={t('account.signInToSeeYour')} isMarked {...page}>
      {children}
    </SignedIn>
  </div>
);
