import { useEffect, useState } from 'react';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Panel } from '../../components/Panel.jsx';
import { useUnread } from '../notifications/useUnread.js';
import { AccountFrame } from './AccountFrame.jsx';

/** What the browser answers, as a badge and what it means. */
const MICROPHONE = {
  granted: ['Allowed', 'green', "To stop it, open this site's settings in your browser."],
  denied: ['Blocked', 'red', "To allow it, open this site's settings in your browser."],
  prompt: ['Asks first', 'gray', 'Your browser asks the first time you search by voice.'],
  unknown: ['Not known', 'gray', "This browser doesn't say. Its own site settings do."],
};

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

function Alerts() {
  const count = useUnread();
  return (
    <Panel title="Alerts" action={<Badge tone="green">On</Badge>}>
      <p className="text-body">
        News about your posts, comments and listings waits under the bell in the app. Mana Tenali doesn&apos;t
        send alerts to your phone&apos;s lock screen.
      </p>
      <Button to="/notifications" variant="quiet" className="self-start">
        {count ? `See ${count} new` : 'See notifications'}
      </Button>
    </Panel>
  );
}

function Microphone() {
  const state = useMicrophone();
  const [label, tone, about] = MICROPHONE[state] ?? [];
  return (
    <Panel title="Microphone" action={label && <Badge tone={tone}>{label}</Badge>}>
      <p className="text-body">Used only while you search by voice. {about}</p>
    </Panel>
  );
}

export const PermissionsPage = () => (
  <AccountFrame title="Notifications & Permissions">
    {() => (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <Alerts />
        <Microphone />
      </div>
    )}
  </AccountFrame>
);
