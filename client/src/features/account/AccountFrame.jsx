import { SignedIn } from './SignedIn.jsx';

/** Profile and the pages under it: its palette (styles/index.css) and its headings. */
export const AccountFrame = ({ children, ...page }) => (
  <div data-palette="profile">
    <SignedIn icon="person" reason="Sign in to see your profile." isMarked {...page}>
      {children}
    </SignedIn>
  </div>
);
