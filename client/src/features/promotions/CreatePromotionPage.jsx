import { IconLinkCard } from '../../components/CardLink.jsx';
import { PROMOTION_KINDS } from '../../config/modules.js';
import { SignedIn } from '../account/SignedIn.jsx';

const ABOUT = {
  events: 'A festival, class, match or show with a date and a venue',
  offers: 'A price cut or deal at a shop, with its last day',
  ads: 'A banner for a business, with a link or a phone number',
};

/** "Create Promotion": which of the three it is. Each opens its own form. */
export const CreatePromotionPage = () => (
  <SignedIn
    title="Create Promotion"
    icon="celebration"
    reason="Sign in to post an event, offer or advertisement."
    about="Choose what you want to share"
    photo="municipality"
  >
    {() => (
      <ul className="grid gap-3 sm:grid-cols-2">
        {PROMOTION_KINDS.map(({ key, path, create, icon, tile }) => (
          <li key={key}>
            <IconLinkCard to={`${path}/new`} icon={icon} tile={tile} label={create} about={ABOUT[key]} />
          </li>
        ))}
      </ul>
    )}
  </SignedIn>
);
