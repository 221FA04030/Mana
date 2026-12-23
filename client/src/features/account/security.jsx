import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { Loaded, Panel } from '../../components/Panel.jsx';
import { apiGet, apiSend } from '../../lib/api.js';
import { formatMoment } from '../../lib/format.js';
import { useAction, useSignOut } from '../auth/useAuth.js';
import { deviceName } from './deviceName.js';

const CHANGES_DEVICES = { refresh: [['sessions']] };

export function PasswordForm() {
  const change = useAction((body) => apiSend('POST', '/auth/password', body), {
    ...CHANGES_DEVICES,
    done: ['success', 'Password changed successfully!', 'Use the new one next time you sign in.'],
  });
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

/** Every device the person is signed in on, and the way to sign one out. */
export function Devices() {
  const query = useQuery({
    queryKey: ['sessions'],
    queryFn: ({ signal }) => apiGet('/auth/sessions', { signal }),
    staleTime: 0,
  });
  const end = useAction((id) => apiSend('DELETE', `/auth/sessions/${id}`), {
    ...CHANGES_DEVICES,
    done: 'That device is signed out.',
  });
  const endOthers = useAction(() => apiSend('POST', '/auth/sessions/end-others'), {
    ...CHANGES_DEVICES,
    done: 'Your other devices are signed out.',
  });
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
                    <span className="block font-bold break-words">{deviceName(device)}</span>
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
