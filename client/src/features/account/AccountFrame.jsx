import { TextLink } from '../../components/Button.jsx';
import { Icon } from '../../components/Icon.jsx';
import { SignedIn } from './SignedIn.jsx';

/** Profile and the pages under it: its palette (styles/index.css), its headings and the way back. */
export const AccountFrame = ({ hasBack = true, children, ...page }) => (
  <div data-palette="profile">
    {hasBack && (
      <p className="flex items-center px-4 pb-1 text-body text-brand-green">
        <Icon name="chevron_left" size={20} className="-ml-1.5" />
        <TextLink to="/profile" isTall>
          My Profile
        </TextLink>
      </p>
    )}
    <SignedIn icon="person" reason="Sign in to see your profile." isMarked {...page}>
      {children}
    </SignedIn>
  </div>
);
