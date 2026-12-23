import { IconLinkCard } from '../../components/CardLink.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Page } from '../../components/Page.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useModules } from '../auth/useModules.js';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';

export function ExplorePage() {
  usePageTitle('Discover');
  const modules = useModules();
  return (
    <Page>
      <LeafyTop />
      <FeatureHead photo="gandhi-chowk" title="Discover Tenali" about="Everything in town, in one place" />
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
