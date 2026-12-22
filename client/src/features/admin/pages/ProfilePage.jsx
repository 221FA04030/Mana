import { Button } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { Devices, PasswordForm } from '../../account/security.jsx';
import { useMe } from '../../auth/useAuth.js';
import { AdminHead, Panel } from '../ui/parts.jsx';
import { formatMoment } from '../words.js';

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
      <AdminHead title="Admin Profile">
        <Button to="/profile" variant="quiet">
          Edit name and photo
        </Button>
      </AdminHead>
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Panel title="You">
          <div className="flex items-center gap-3">
            <Photo src={user.avatarUrl} icon="person_fill" tile="green" className="h-16 w-16 rounded-full" />
            <div className="min-w-0">
              <p className="truncate text-lead font-extrabold">{user.name}</p>
              <p className="truncate text-small text-ink-muted">{user.email}</p>
            </div>
          </div>
          <Facts
            rows={[
              ['Role', user.roleName],
              ['Last sign-in', user.lastLoginAt && formatMoment(user.lastLoginAt)],
              ['Permissions', `${user.permissions.length}`],
            ]}
          />
        </Panel>
        <Devices />
        <PasswordForm />
        <Panel title="What you may do" about="Someone else with permission changes this, never you.">
          <dl className="flex flex-col divide-y divide-border">
            {grouped(user.permissions).map(([group, actions]) => (
              <div key={group} className="flex justify-between gap-4 py-2 text-body">
                <dt className="font-bold capitalize">{group === 'streetfood' ? 'Street food' : group}</dt>
                <dd className="text-right text-ink-muted">{actions.join(', ')}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </>
  );
}
