import { Button, TextLink } from '../../components/Button.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Panel } from '../../components/Panel.jsx';
import { formatDay } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { TERMS } from '../auth/terms.js';
import { useAuthOptions, useMe } from '../auth/useAuth.js';
import { say, t } from '../../i18n/t.js';

/** The day the words below last changed in what they say. */
const UPDATED = '2026-12-25T06:30:00.000Z';

const PRIVACY = [
  [
    'legal.whatWeKeep',
    'legal.yourAccountDetails',
    'legal.whatYouPublish',
    'legal.jobApplications',
    'legal.howYouUseIt',
  ],
  ['legal.whatWeUseItFor', 'legal.toRunYourAccount'],
  ['legal.whoCanSeeIt', 'legal.otherMembersSee', 'legal.adminsSee'],
  ['legal.companiesThatHelp', 'legal.whichCompanies'],
  ['legal.whatThePhoneAsks', 'legal.phonePermissions'],
  ['legal.howLong', 'legal.keptUntilDeleted'],
  ['legal.howItIsProtected', 'legal.protection'],
  ['legal.yourChoices', 'legal.changeOrDelete'],
  ['legal.age', 'legal.forAdults'],
];

const Words = ({ children }) => <p className="text-reading leading-relaxed">{children}</p>;

/** How to reach the people who run Mana Tenali: only when the server has been given an address to show. */
function Contact() {
  const email = useAuthOptions()?.supportEmail;
  if (!email) return null;
  return (
    <Panel title={t('legal.contact')}>
      <Words>
        {t('legal.writeToUs')}{' '}
        <a href={`mailto:${email}`} className="font-bold break-words text-brand-green hover:underline">
          {email}
        </a>
      </Words>
    </Panel>
  );
}

function Legal({ title, parts, children }) {
  usePageTitle(title);
  return (
    <Page width="reading">
      <PageTop title={title} />
      <p className="text-small text-ink-muted">{t('legal.lastUpdated', { day: formatDay(UPDATED) })}</p>
      {say(parts).map(([heading, ...texts]) => (
        <Panel key={heading} title={heading}>
          {texts.map((text) => (
            <Words key={text}>{text}</Words>
          ))}
        </Panel>
      ))}
      {children}
      <Contact />
    </Page>
  );
}

export const PrivacyPage = () => (
  <Legal title={t('legal.privacyPolicy')} parts={PRIVACY}>
    <p className="text-body">
      <TextLink to="/delete-account">{t('legal.howToDelete')}</TextLink>
    </p>
  </Legal>
);

export const TermsPage = () => (
  <Legal title={t('auth.termsAndConditions')} parts={TERMS}>
    <p className="text-body">
      <TextLink to="/privacy">{t('legal.privacyPolicy')}</TextLink>
    </p>
  </Legal>
);

/** The address Google Play shows people who want their account gone, also without the app. */
export function DeleteAccountPage() {
  const { user } = useMe();
  const next = '/profile/security#delete-account';
  return (
    <Legal
      title={t('legal.deleteYourAccount')}
      parts={[
        ['legal.howToDelete', 'legal.deleteSteps'],
        ['legal.whatIsDeleted', 'legal.deletedAtOnce'],
        ['legal.whatIsKept', 'legal.keptAfterwards'],
      ]}
    >
      <Button to={user ? next : `/login?next=${encodeURIComponent(next)}`} className="self-start">
        {user ? t('settings.security') : t('legal.signInToDelete')}
      </Button>
      <p className="text-body">
        <TextLink to="/forgot-password">{t('legal.forgotFirst')}</TextLink>
      </p>
    </Legal>
  );
}
