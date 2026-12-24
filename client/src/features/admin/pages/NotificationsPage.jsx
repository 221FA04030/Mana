import { Button } from '../../../components/Button.jsx';
import { can } from '../../../lib/access.js';
import { useMe } from '../../auth/useAuth.js';
import { NotificationList } from '../../notifications/NotificationsPage.jsx';
import { useWaiting } from '../AdminLayout.jsx';
import { AdminHead, MetricCard, Panel } from '../ui/parts.jsx';
import { t } from '../../../i18n/t.js';

/** What the bell stands for: work that waits for this administrator, then their own notifications. */
export function AdminNotificationsPage() {
  const { user } = useMe();
  const { waiting, reports, reviewing } = useWaiting();
  const work = [
    [t('common.waitingForApproval'), 'fact_check', waiting, '/admin/approvals'],
    [t('admin.newReports'), 'flag', reports, '/admin/reports'],
    [t('admin.reportsUnderReview'), 'gavel', reviewing, '/admin/reports?status=reviewing'],
  ].filter(([, , value]) => value !== null && value !== undefined);
  return (
    <>
      <AdminHead title={t('navigation.notifications')} about={t('admin.workThatWaitsForYou')}>
        {can(user, 'announcements.view') && (
          <Button to="/admin/announcements" variant="quiet">
            {t('admin.announcementsToMembers')}
          </Button>
        )}
      </AdminHead>
      {work.length > 0 && (
        <ul className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {work.map(([label, icon, value, to]) => (
            <li key={label}>
              <MetricCard label={label} icon={icon} value={value} to={to} />
            </li>
          ))}
        </ul>
      )}
      <Panel title={t('admin.yourNotifications')}>
        <NotificationList />
      </Panel>
    </>
  );
}
