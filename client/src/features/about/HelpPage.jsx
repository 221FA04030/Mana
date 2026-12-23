import { TextLink } from '../../components/Button.jsx';
import { Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';

const ANSWERS = [
  {
    title: 'Buying or renting',
    text: 'Open the item and tap "Show phone number" to call its owner. Meet in person, check first, and never send money in advance.',
    to: '/explore',
    link: 'Browse categories',
  },
  {
    title: 'Adding something of yours',
    text: 'Some things are checked by an admin before others can see them. Your activity shows where each one stands.',
    to: '/activity',
    link: 'See your activity',
  },
  {
    title: 'Something looks wrong',
    text: 'Use the Report button on the post, listing, place, event or person. An admin will look at it.',
  },
  {
    title: 'Your account and password',
    text: 'Change your password, or sign out of other devices, under Account & Security.',
    to: '/profile/security',
    link: 'Open Account & Security',
  },
];

export function HelpPage() {
  usePageTitle('Help & Support');
  return (
    <Page width="reading">
      <PageTop title="Help & Support" />
      {ANSWERS.map(({ title, text, to, link }) => (
        <Part key={title} title={title}>
          <p className="text-reading leading-relaxed">{text}</p>
          {to && (
            <p className="text-body">
              <TextLink to={to}>{link}</TextLink>
            </p>
          )}
        </Part>
      ))}
    </Page>
  );
}
