import { Button } from '../../components/Button.jsx';
import { MtLogo } from '../../components/Logo.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Panel } from '../../components/Panel.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { t } from '../../i18n/t.js';

export function AboutPage() {
  usePageTitle(t('navigation.about'));
  return (
    <Page width="reading">
      <PageTop title={t('navigation.about')} />
      <Panel>
        <MtLogo className="h-16 w-16" />
        <p className="text-reading leading-relaxed">{t('about.manaTenaliBringsTheTown')}</p>
        <p className="text-reading leading-relaxed">{t('about.everythingHereIsAddedBy')}</p>
        <Button to="/explore" className="self-start">
          {t('common.exploreTenali')}
        </Button>
      </Panel>
    </Page>
  );
}
