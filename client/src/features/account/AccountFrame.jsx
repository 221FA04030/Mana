import { SignedIn } from './SignedIn.jsx';
import { t } from '../../i18n/t.js';

/** Profile and the pages under it: its palette (styles/index.css). */
export const AccountFrame = ({ children, ...page }) => (
  <div data-palette="profile">
    <SignedIn icon="person" reason={t('account.signInToSeeYour')} {...page}>
      {children}
    </SignedIn>
  </div>
);
