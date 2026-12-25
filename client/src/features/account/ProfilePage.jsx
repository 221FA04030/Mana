import { isStaff } from '../../lib/access.js';
import { AccountFrame } from './AccountFrame.jsx';
import { ActivityCard, ProfileSection, Row, RowGroup } from './parts.jsx';
import { AppearanceRow, LanguageRow } from './PreferenceRows.jsx';
import { ProfileHero } from './ProfileHero.jsx';
import { SignOutActions } from './SignOutActions.jsx';
import { t } from '../../i18n/t.js';

/** No `to`: Mana Tenali does not have it, and the card says so. */
const ACTIVITY = [
  {
    to: '/activity?tab=listings',
    icon: 'storefront_outline',
    get title() {
      return t('account.myListings');
    },
    get about() {
      return t('account.businessesProducts');
    },
  },
  {
    icon: 'event_available',
    get title() {
      return t('account.myBookings');
    },
    get about() {
      return t('account.rentalsServices');
    },
  },
  {
    to: '/activity?tab=saved',
    icon: 'bookmark',
    get title() {
      return t('account.savedItems');
    },
    get about() {
      return t('account.shopsOffersEvents');
    },
  },
  {
    to: '/activity?tab=posts',
    icon: 'groups',
    get title() {
      return t('navigation.myPosts');
    },
    get about() {
      return t('account.communityUpdates');
    },
  },
  {
    to: '/notifications',
    icon: 'notifications',
    get title() {
      return t('navigation.notifications');
    },
    get about() {
      return t('account.allYourAlerts');
    },
  },
  {
    to: '/activity',
    icon: 'schedule',
    get title() {
      return t('account.activityHistory');
    },
    get about() {
      return t('account.yourRecentActions');
    },
  },
];

export function ProfilePage() {
  return (
    <AccountFrame title={t('account.myProfile')}>
      {(user) => (
        <>
          <ProfileHero user={user} />
          <ProfileSection id="my-activity" title={t('navigation.myActivity')}>
            <ul className="grid grid-cols-2 gap-2.5 xs:grid-cols-3 sm:gap-3">
              {ACTIVITY.map((card) => (
                <li key={card.title}>
                  <ActivityCard {...card} />
                </li>
              ))}
            </ul>
          </ProfileSection>
          <div className="grid items-start gap-4 lg:grid-cols-2">
            <ProfileSection id="my-account" title={t('account.myAccount')}>
              <RowGroup>
                <Row
                  to="/profile/edit"
                  icon="person"
                  title={t('account.personalInformation')}
                  about={t('account.yourNameEmailAndLocality')}
                />
                <Row
                  to="/profile/security"
                  icon="verified_user"
                  title={t('settings.security')}
                  about={t('settings.securityAbout')}
                />
                <Row
                  to="/privacy"
                  icon="description"
                  title={t('legal.privacyPolicy')}
                  about={t('legal.privacyAbout')}
                />
                {isStaff(user) && (
                  <Row
                    to="/admin"
                    icon="dashboard"
                    title={t('account.adminDashboard')}
                    about={t('account.approvalsReportsAndPeople')}
                  />
                )}
              </RowGroup>
            </ProfileSection>
            <div className="lg:row-span-2">
              <ProfileSection id="settings" title={t('settings.title')}>
                <RowGroup>
                  <LanguageRow />
                  <AppearanceRow />
                  <Row
                    to="/profile/permissions"
                    icon="notifications"
                    title={t('settings.permissions')}
                    about={t('settings.permissionsAbout')}
                  />
                  <Row
                    icon="settings"
                    title={t('settings.preferences')}
                    about={t('settings.preferencesAbout')}
                  />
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
