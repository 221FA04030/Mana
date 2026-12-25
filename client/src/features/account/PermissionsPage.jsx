import { useEffect, useState } from 'react';
import { Badge } from '../../components/Badge.jsx';
import { Panel } from '../../components/Panel.jsx';
import { PreferencesPanel } from '../notifications/PreferencesPanel.jsx';
import { AccountFrame } from './AccountFrame.jsx';
import { t, words } from '../../i18n/t.js';

/** What the browser answers, as a badge and what it means. */
const MICROPHONE = words({
  granted: ['account.allowed', 'green', 'account.toStopItOpenThis'],
  denied: ['account.blocked', 'red', 'account.toAllowItOpenThis'],
  prompt: ['account.asksFirst', 'gray', 'account.yourBrowserAsksTheFirst'],
  unknown: ['account.notKnown', 'gray', 'account.thisBrowserDoesntSayIts'],
});

/** Whether this site may use the microphone; follows changes made while the page is open. */
function useMicrophone() {
  const [state, setState] = useState(null);
  useEffect(() => {
    let status;
    let isGone = false;
    const read = () => setState(status.state);
    const ask = async () => navigator.permissions.query({ name: 'microphone' });
    ask().then(
      (answer) => {
        if (isGone) return;
        status = answer;
        read();
        status.addEventListener('change', read);
      },
      () => !isGone && setState('unknown'),
    );
    return () => {
      isGone = true;
      status?.removeEventListener('change', read);
    };
  }, []);
  return state;
}

function Microphone() {
  const state = useMicrophone();
  const [label, tone, about] = MICROPHONE[state] ?? [];
  return (
    <Panel title={t('account.microphone')} action={label && <Badge tone={tone}>{label}</Badge>}>
      <p className="text-body">{t('account.usedOnlyWhileYouSearch', { about })}</p>
    </Panel>
  );
}

export const PermissionsPage = () => (
  <AccountFrame title={t('settings.permissions')}>
    {() => (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <PreferencesPanel />
        <Microphone />
      </div>
    )}
  </AccountFrame>
);
