import { TextLink } from '../../components/Button.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Panel } from '../../components/Panel.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { t, words } from '../../i18n/t.js';

const ANSWERS = [
  {
    get title() {
      return t('about.buyingOrRenting');
    },
    get text() {
      return t('about.openTheItemAndTap');
    },
    to: '/explore',
    get link() {
      return t('common.browseCategories');
    },
  },
  {
    get title() {
      return t('about.addingSomethingOfYours');
    },
    get text() {
      return t('about.someThingsAreCheckedBy');
    },
    to: '/activity',
    get link() {
      return t('about.seeYourActivity');
    },
  },
  words({ title: 'about.somethingLooksWrong', text: 'about.useTheReportButtonOn' }),
  {
    get title() {
      return t('about.yourAccountAndPassword');
    },
    get text() {
      return t('about.changeYourPasswordOrSign');
    },
    to: '/profile/security',
    get link() {
      return t('about.openAccountAndSecurity');
    },
  },
];

export function HelpPage() {
  usePageTitle(t('navigation.help'));
  return (
    <Page width="reading">
      <PageTop title={t('navigation.help')} />
      {ANSWERS.map(({ title, text, to, link }) => (
        <Panel key={title} title={title}>
          <p className="text-reading leading-relaxed">{text}</p>
          {to && (
            <p className="text-body">
              <TextLink to={to}>{link}</TextLink>
            </p>
          )}
        </Panel>
      ))}
    </Page>
  );
}
