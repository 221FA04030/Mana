import { isStaff } from '../../lib/access.js';
import { AccountFrame } from './AccountFrame.jsx';
import { ActivityCard, ProfileSection, Row, RowGroup } from './parts.jsx';
import { ProfileHero } from './ProfileHero.jsx';
import { SignOutActions } from './SignOutActions.jsx';

/** No `to`: Mana Tenali does not have it, and the card says so. */
const ACTIVITY = [
  {
    to: '/activity?tab=listings',
    icon: 'storefront_outline',
    title: 'My Listings',
    about: 'Businesses, products',
  },
  { icon: 'event_available', title: 'My Bookings', about: 'Rentals, services' },
  { to: '/activity?tab=saved', icon: 'bookmark', title: 'Saved Items', about: 'Shops, offers, events' },
  { to: '/activity?tab=posts', icon: 'groups', title: 'My Posts', about: 'Community updates' },
  { to: '/notifications', icon: 'notifications', title: 'Notifications', about: 'All your alerts' },
  { to: '/activity', icon: 'schedule', title: 'Activity History', about: 'Your recent actions' },
];

const LANGUAGES = (
  <>
    English / <span lang="te">తెలుగు</span>
  </>
);

export function ProfilePage() {
  return (
    <AccountFrame title="My Profile" hasBack={false}>
      {(user) => (
        <>
          <ProfileHero user={user} />
          <ProfileSection id="my-activity" title="My Activity">
            <ul className="grid grid-cols-2 gap-2.5 xs:grid-cols-3 sm:gap-3">
              {ACTIVITY.map((card) => (
                <li key={card.title}>
                  <ActivityCard {...card} />
                </li>
              ))}
            </ul>
          </ProfileSection>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ProfileSection id="my-account" title="My Account">
              <RowGroup>
                <Row
                  to="/profile/edit"
                  icon="person"
                  title="Personal Information"
                  about="Your name, email and locality"
                />
                <Row
                  to="/profile/security"
                  icon="verified_user"
                  title="Account & Security"
                  about="Password, login and security settings"
                />
                {isStaff(user) && (
                  <Row
                    to="/admin"
                    icon="dashboard"
                    title="Admin Dashboard"
                    about="Approvals, reports and people"
                  />
                )}
              </RowGroup>
            </ProfileSection>
            <div className="lg:row-span-2">
              <ProfileSection id="settings" title="Settings">
                <RowGroup>
                  <Row icon="translate" title="Language" about={LANGUAGES} />
                  <Row icon="dark_mode" title="Appearance" about="Light mode, dark mode and display" />
                  <Row
                    to="/profile/permissions"
                    icon="notifications"
                    title="Notifications & Permissions"
                    about="Your alerts and app permissions"
                  />
                  <Row icon="settings" title="App Preferences" about="Data usage, downloads and more" />
                </RowGroup>
              </ProfileSection>
            </div>
            <SignOutActions />
          </div>
        </>
      )}
    </AccountFrame>
  );
}
