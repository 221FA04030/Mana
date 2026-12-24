import { IconLinkCard } from '../../components/CardLink.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Page } from '../../components/Page.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useModules } from '../auth/useModules.js';
import { t } from '../../i18n/t.js';

export function ExplorePage() {
  usePageTitle(t('navigation.discover'));
  const modules = useModules();
  return (
    <Page>
      <FeatureHead
        photo="gandhi-chowk"
        title={t('explore.discoverTenali')}
        about={t('explore.everythingInTownInOne')}
      />
      <ul className={CARD_GRID}>
        {modules.map((module) => {
          const { key, label, icon, tile, about } = module;
          return (
            <li key={key}>
              <IconLinkCard to={module.path} icon={icon} tile={tile} label={label} about={about} />
            </li>
          );
        })}
      </ul>
    </Page>
  );
}
