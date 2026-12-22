import { TypeTabs } from '../../components/TypeTabs.jsx';
import { PROMOTION_KINDS } from '../../config/modules.js';

const TABS = Object.fromEntries(PROMOTION_KINDS.map(({ path, label }) => [path, label]));

/** The three parts of Events & Promotions, on each of their lists. */
export const PromotionTabs = () => <TypeTabs label="Events & Promotions" tabs={TABS} />;
