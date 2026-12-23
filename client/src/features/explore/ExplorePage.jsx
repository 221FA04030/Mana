import { IconLinkCard } from '../../components/CardLink.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useModules } from '../auth/useModules.js';

export function ExplorePage() {
  usePageTitle('Discover');
  const modules = useModules();
  return (
    <Page>
      <PageTop title="Discover Tenali" />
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
