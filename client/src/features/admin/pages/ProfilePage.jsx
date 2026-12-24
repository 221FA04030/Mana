import { Button } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { Devices, PasswordForm } from '../../account/security.jsx';
import { useMe } from '../../auth/useAuth.js';
import { AdminHead, Panel } from '../ui/parts.jsx';
import { ACTION_NAMES, formatMoment, GROUP_NAMES } from '../words.js';
import { fromServer, t } from '../../../i18n/t.js';

/** "users.view", "users.edit" -> { users: ['view', 'edit'] } */
const grouped = (permissions) => {
  const groups = {};
  for (const name of permissions) {
    const [group, action] = name.split('.');
    (groups[group] ??= []).push(action);
  }
  return Object.entries(groups);
};

export function AdminProfilePage() {
  const { user } = useMe();
  return (
    <>
      <AdminHead title={t('admin.adminProfile2')}>
        <Button to="/profile" variant="quiet">
          {t('admin.editNameAndPhoto')}
        </Button>
      </AdminHead>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title={t('admin.you')}>
          <div className="flex items-center gap-3">
            <Photo src={user.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
            <div className="min-w-0">
              <p className="truncate text-lead font-extrabold">{user.name}</p>
              <p className="truncate text-small text-ink-muted">{user.email}</p>
            </div>
          </div>
          <Facts
            rows={[
              [t('admin.role'), fromServer(user.roleName)],
              [t('admin.lastSignIn'), user.lastLoginAt && formatMoment(user.lastLoginAt)],
              [t('admin.permissions'), `${user.permissions.length}`],
            ]}
          />
        </Panel>
        <Devices />
        <PasswordForm />
        <Panel title={t('admin.whatYouMayDo')} about={t('admin.someoneElseWithPermissionChanges')}>
          <dl className="flex flex-col divide-y divide-border">
            {grouped(user.permissions).map(([group, actions]) => (
              <div key={group} className="flex justify-between gap-4 py-2 text-body">
                <dt className="font-bold">{GROUP_NAMES[group] ?? group}</dt>
                <dd className="text-right text-ink-muted">
                  {actions.map((action) => ACTION_NAMES[action] ?? action).join(', ')}
                </dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
