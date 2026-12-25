import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { apiGet } from '../../lib/api.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { AnnouncementView } from './AnnouncementView.jsx';
import { t } from '../../i18n/t.js';

export function AnnouncementPage() {
  const { id } = useParams();
  const query = useQuery({
    queryKey: ['announcement', id],
    queryFn: async ({ signal }) => (await apiGet(`/notifications/announcements/${id}`, { signal })).data,
  });
  usePageTitle(query.data?.title ?? t('notifications.announcement'));
  return (
    <Page width="reading">
      <PageTop title={t('notifications.announcement')} />
      <DetailState
        query={query}
        icon="campaign"
        missing={t('notifications.announcementIsGone')}
        back={{ to: '/notifications', label: t('navigation.notifications') }}
      >
        {(item) => <AnnouncementView item={item} />}
      </DetailState>
    </Page>
  );
}
