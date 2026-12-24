import { LineTabs } from '../../components/LineTabs.jsx';
import { PROMOTION_KINDS } from '../../config/modules.js';
import { t } from '../../i18n/t.js';

const tabs = () => Object.fromEntries(PROMOTION_KINDS.map(({ path, label }) => [path, label]));

/** The three parts of Events & Promotions, on each of their lists. */
export const PromotionTabs = () => <LineTabs label={t('common.eventsAndPromotions')} tabs={tabs()} />;
