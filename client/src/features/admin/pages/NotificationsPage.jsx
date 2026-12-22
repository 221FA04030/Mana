import { Button } from '../../../components/Button.jsx';
import { can } from '../../../lib/access.js';
import { useMe } from '../../auth/useAuth.js';
import { NotificationList } from '../../notifications/NotificationsPage.jsx';
import { useWaiting } from '../AdminLayout.jsx';
import { AdminHead, MetricCard, Panel } from '../ui/parts.jsx';

/** What the bell stands for: work that waits for this administrator, then their own notifications. */
export function AdminNotificationsPage() {
  const { user } = useMe();
  const { waiting, reports, reviewing } = useWaiting();
  const work = [
    ['Waiting for approval', 'fact_check', waiting, '/admin/approvals'],
    ['New reports', 'flag', reports, '/admin/reports'],
    ['Reports under review', 'gavel', reviewing, '/admin/reports?status=reviewing'],
  ].filter(([, , value]) => value !== null && value !== undefined);
  return (
    <>
      <AdminHead title="Notifications" about="Work that waits for you, and news about what you publish">
        {can(user, 'announcements.view') && (
          <Button to="/admin/announcements" variant="quiet">
            Announcements to members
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
      <Panel title="Your notifications">
        <NotificationList />
      </Panel>
    </>
  );
}
