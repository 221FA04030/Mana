import { IconLinkCard } from '../../components/CardLink.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Page } from '../../components/Page.jsx';
import { CARD_GRID } from '../../components/surfaces.js';
import { MODULES } from '../../config/modules.js';
import { usePageTitle } from '../../lib/usePageTitle.js';

export function ExplorePage() {
  usePageTitle('Explore');
  return (
    <Page>
      <PageHeading>Explore Tenali</PageHeading>
      <ul className={CARD_GRID}>
        {MODULES.map((module) => {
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
