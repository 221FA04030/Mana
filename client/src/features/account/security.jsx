import { useQuery } from '@tanstack/react-query';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { Loaded, Panel } from '../../components/Panel.jsx';
import { apiGet, apiSend } from '../../lib/api.js';
import { formatMoment } from '../../lib/format.js';
import { useAction, useSignOut } from '../auth/useAuth.js';
import { deviceName } from './deviceName.js';
import { t } from '../../i18n/t.js';

const CHANGES_DEVICES = { refresh: [['sessions']] };

export function PasswordForm() {
  const change = useAction((body) => apiSend('POST', '/auth/password', body), {
    ...CHANGES_DEVICES,
    done: ['success', t('account.passwordChangedSuccessfully'), t('account.useTheNewOneNext')],
  });
  const errors = change.error?.fields ?? {};
  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    change.mutate(Object.fromEntries(new FormData(form)), { onSuccess: () => form.reset() });
  }
  return (
    <Panel title={t('account.changePassword')} about={t('account.yourOtherDevicesAreSigned')}>
      <Form onSubmit={onSubmit}>
        <Field
          label={t('account.passwordNow')}
          name="password"
          type="password"
          autoComplete="current-password"
          error={errors.password}
        />
        <Field
          label={t('account.newPassword')}
          name="newPassword"
          type="password"
          autoComplete="new-password"
          hint={t('account.atLeast8Characters')}
          error={errors.newPassword}
        />
        <FormError error={change.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" isBusy={change.isPending}>
            {t('account.changePassword')}
          </Button>
          <span role="status" className="text-small font-semibold text-brand-green-dark">
            {change.isSuccess && t('account.changed')}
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
    done: t('account.thatDeviceIsSignedOut'),
  });
  const endOthers = useAction(() => apiSend('POST', '/auth/sessions/end-others'), {
    ...CHANGES_DEVICES,
    done: t('account.yourOtherDevicesAreSigned'),
  });
  const signOut = useSignOut('/auth/logout');
  return (
    <Panel title={t('account.whereYouAreSignedIn')}>
      <Loaded query={query} title={t('account.yourDevices')} height="h-24">
        {(sessions) => (
          <>
            <ul className="flex flex-col divide-y divide-border">
              {sessions.map(({ id, device, createdAt, isThis }) => (
                <li key={id} className="flex items-center justify-between gap-3 py-2.5 text-body">
                  <span className="min-w-0">
                    <span className="block font-bold break-words">{deviceName(device)}</span>
                    <span className="block text-small text-ink-muted">
                      {t('account.signedInCreatedat', { createdAt: formatMoment(createdAt) })}
                    </span>
                  </span>
                  {isThis ? (
                    <Badge tone="green">{t('account.thisDevice')}</Badge>
                  ) : (
                    <Button size="sm" variant="quiet" disabled={end.isPending} onClick={() => end.mutate(id)}>
                      {t('common.signOut')}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
            <FormError error={end.error ?? endOthers.error ?? signOut.error} />
            <div className="flex flex-wrap gap-2">
              <Button variant="quiet" disabled={signOut.isPending} onClick={() => signOut.mutate()}>
                {t('account.signOutHere')}
              </Button>
              {sessions.length > 1 && (
                <Button variant="quiet" disabled={endOthers.isPending} onClick={() => endOthers.mutate()}>
                  {t('account.signOutEverywhereElse')}
                </Button>
              )}
            </div>
          </>
        )}
      </Loaded>
    </Panel>
  );
}
