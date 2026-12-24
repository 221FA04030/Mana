import { Button } from '../components/Button.jsx';
import { Page } from '../components/Page.jsx';
import { PageTop } from '../components/PageTop.jsx';
import { StateCard } from '../components/StateCard.jsx';
import { usePageTitle } from '../lib/usePageTitle.js';
import { t } from '../i18n/t.js';

export function NotFoundPage() {
  usePageTitle(t('common.pageNotFound'));
  const home = <Button to="/">{t('common.goToHome')}</Button>;
  return (
    <Page>
      <PageTop />
      <StateCard isPage icon="explore" title={t('common.weCouldntFindThatPage')} action={home} />
    </Page>
  );
}

export function CrashPage() {
  const reload = <Button href="/">{t('common.reloadManaTenali')}</Button>;
  return (
    <div className="mx-auto max-w-narrow px-4 pt-16">
      <StateCard
        isPage
        role="alert"
        icon="cloud_off"
        title={t('common.somethingWentWrong')}
        action={reload}
      />
    </div>
  );
}
