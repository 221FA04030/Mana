import { IconLinkCard } from '../../components/CardLink.jsx';
import { PROMOTION_KINDS } from '../../config/modules.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { t, words } from '../../i18n/t.js';

const ABOUT = words({
  events: 'promotions.aFestivalClassMatchOr',
  offers: 'promotions.aPriceCutOrDeal',
  ads: 'promotions.aBannerForABusiness',
});

/** "Create Promotion": which of the three it is. Each opens its own form. */
export const CreatePromotionPage = () => (
  <SignedIn
    title={t('common.createPromotion')}
    icon="celebration"
    reason={t('promotions.signInToPostAn')}
    about={t('promotions.chooseWhatYouWantTo')}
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
