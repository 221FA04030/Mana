import { Button } from '../../components/Button.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Loaded, Panel } from '../../components/Panel.jsx';
import { Switch } from '../../components/Switch.jsx';
import { isAndroidApp } from './androidPush.js';
import { canPushHere } from './push.js';
import { useUnread } from './useUnread.js';
import { useChangePreferences, usePreferences, usePushPermission } from './usePreferences.js';
import { t } from '../../i18n/t.js';

const CHOICES = [
  ['events', () => t('notifications.eventNotifications'), () => t('notifications.eventNotificationsAbout')],
  ['offers', () => t('notifications.offerNotifications'), () => t('notifications.offerNotificationsAbout')],
  [
    'promotions',
    () => t('notifications.promotionNotifications'),
    () => t('notifications.promotionNotificationsAbout'),
  ],
];

/** What keeps push messages from this browser, in words; nothing when they can come. */
function problemOf(values, permission) {
  if (!values.hasPush) return t('notifications.pushNeedsServerKey');
  if (!canPushHere(values)) return t('notifications.pushOnlyInApp');
  return {
    unsupported: isAndroidApp() ? t('notifications.pushNeedsNewApp') : t('notifications.pushUnsupported'),
    denied: isAndroidApp() ? t('notifications.pushBlockedOnPhone') : t('notifications.pushBlocked'),
  }[permission];
}

function Preferences({ values }) {
  const { pushSetup, pushEnabled } = values;
  const change = useChangePreferences(pushSetup);
  const permission = usePushPermission();
  const problem = problemOf(values, permission);
  const isAllowed = permission === 'granted';
  return (
    <>
      <div className="flex flex-col divide-y divide-border">
        {CHOICES.map(([name, label, hint]) => (
          <Switch
            key={name}
            label={label()}
            hint={hint()}
            isOn={values[name]}
            disabled={change.isPending}
            onChange={(isOn) => change.mutate({ [name]: isOn })}
          />
        ))}
        <Switch
          label={t('notifications.pushNotifications')}
          hint={t('notifications.pushNotificationsAbout')}
          isOn={pushEnabled}
          // On for the account, it can always be switched off, also where this browser cannot show them.
          disabled={change.isPending || (!pushEnabled && Boolean(problem || !permission))}
          onChange={(isOn) => change.mutate({ pushEnabled: isOn })}
        />
      </div>
      {problem && <Notice>{problem}</Notice>}
      {!problem && permission && pushEnabled && !isAllowed && (
        <Button
          variant="soft"
          className="self-start"
          isBusy={change.isPending}
          onClick={() => change.mutate({ pushEnabled: true })}
        >
          {t('notifications.allowOnThisDevice')}
        </Button>
      )}
      <p className="text-small text-ink-muted">{t('notifications.announcementsAlwaysCome')}</p>
    </>
  );
}

/** In Settings: what to hear about, and whether also outside the app. */
export function PreferencesPanel() {
  const query = usePreferences();
  const count = useUnread();
  return (
    <Panel title={t('navigation.notifications')}>
      <Loaded query={query} title={t('notifications.preferences')} height="h-40">
        {(values) => <Preferences values={values} />}
      </Loaded>
      <Button to="/notifications" variant="quiet" className="self-start">
        {count ? t('account.seeCountNew', { count }) : t('account.seeNotifications')}
      </Button>
    </Panel>
  );
}
