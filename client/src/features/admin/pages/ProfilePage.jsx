import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Facts } from '../../../components/Facts.jsx';
import { Field, Form, FormError } from '../../../components/Field.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { apiGet, apiSend } from '../../../lib/api.js';
import { useMe, useSignOut } from '../../auth/useAuth.js';
import { AdminHead, Loaded, Panel } from '../ui/parts.jsx';
import { useAdminAction } from '../useAdmin.jsx';
import { formatMoment } from '../words.js';

function PasswordForm() {
  const change = useAdminAction((body) => apiSend('POST', '/auth/password', body));
  const errors = change.error?.fields ?? {};
  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    change.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() });
  }
  return (
    <Panel title="Change password" about="Your other devices are signed out.">
      <Form onSubmit={onSubmit}>
        <Field
          label="Password now"
          name="password"
          type="password"
          autoComplete="current-password"
          error={errors.password}
        />
        <Field
          label="New password"
          name="newPassword"
          type="password"
          autoComplete="new-password"
          hint="At least 8 characters"
          error={errors.newPassword}
        />
        <FormError error={change.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" isBusy={change.isPending}>
            Change password
          </Button>
          <span role="status" className="text-small font-semibold text-brand-green-dark">
            {change.isSuccess && 'Changed'}
          </span>
        </div>
      </Form>
    </Panel>
  );
}

function Sessions() {
  const query = useQuery({
    queryKey: ['sessions'],
    queryFn: ({ signal }) => apiGet('/auth/sessions', { signal }),
    staleTime: 0,
  });
  const end = useAdminAction((id) => apiSend('DELETE', `/auth/sessions/${id}`));
  const endOthers = useAdminAction(() => apiSend('POST', '/auth/sessions/end-others'));
  const signOut = useSignOut('/auth/logout');
  return (
    <Panel title="Where you are signed in">
      <Loaded query={query} title="Your devices" height="h-24">
        {(sessions) => (
          <>
            <ul className="flex flex-col divide-y divide-border">
              {sessions.map(({ id, device, createdAt, isThis }) => (
                <li key={id} className="flex items-center justify-between gap-3 py-2.5 text-body">
                  <span className="min-w-0">
                    <span className="block font-bold break-words">{device ?? 'Unknown device'}</span>
                    <span className="block text-small text-ink-muted">
                      Signed in {formatMoment(createdAt)}
                    </span>
                  </span>
                  {isThis ? (
                    <Badge tone="green">This device</Badge>
                  ) : (
                    <Button size="sm" variant="quiet" disabled={end.isPending} onClick={() => end.mutate(id)}>
                      Sign out
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <FormError error={end.error ?? endOthers.error ?? signOut.error} />
            <div className="flex flex-wrap gap-2">
              <Button variant="quiet" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
                Sign out here
              </Button>
              {sessions.length > 1 && (
                <Button variant="quiet" disabled={endOthers.isPending} onClick={() => endOthers.mutate()}>
                  Sign out everywhere else
                </Button>
              )}
            </div>
          </>
        )}
      </Loaded>
    </Panel>
  );
}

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
        <Sessions />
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
