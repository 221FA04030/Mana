import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { useSignOut } from '../auth/useAuth.js';

const WAYS = {
  here: {
    path: '/auth/logout',
    title: 'Sign out?',
    about: 'You will need to sign in again to use Mana Tenali on this device.',
    confirm: 'Yes, sign out',
    variant: 'primary',
  },
  everywhere: {
    path: '/auth/logout-all',
    title: 'Sign out on all devices?',
    about: 'You will be signed out on every phone and computer, including this one.',
    confirm: 'Yes, sign out everywhere',
    variant: 'danger',
  },
};

/** Asks first, then signs out: `way` is a key of WAYS. */
export function SignOutDialog({ way, onClose, onDone }) {
  const { path, title, about, confirm, variant } = WAYS[way];
  const signOut = useSignOut(path);
  return (
    <Dialog title={title} onClose={onClose}>
      <p className="text-body text-ink-muted">{about}</p>
      <FormError error={signOut.error} />
      <div className="flex flex-wrap justify-end gap-2">
        <Button variant="quiet" onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant={variant}
          isBusy={signOut.isPending}
          onClick={() => signOut.mutate(undefined, { onSuccess: onDone })}
        >
          {confirm}
        </Button>
      </div>
    </Dialog>
  );
}

/** Both ways to sign out. Each asks first. */
export function SignOutActions() {
  const [way, setWay] = useState(null);
  return (
    <div className="flex flex-col gap-3 pt-1 xs:flex-row">
      <Button
        variant="outline"
        size="sm"
        className="h-control whitespace-nowrap xs:flex-1"
        onClick={() => setWay('here')}
      >
        <Icon name="logout" size={20} />
        Sign Out
      </Button>
      <Button
        variant="dangerSoft"
        size="sm"
        className="h-control whitespace-nowrap sm:flex-1"
        onClick={() => setWay('everywhere')}
      >
        <Icon name="shield_lock" size={20} />
        Sign Out on All Devices
      </Button>
      {way && <SignOutDialog way={way} onClose={() => setWay(null)} />}
    </div>
  );
}
