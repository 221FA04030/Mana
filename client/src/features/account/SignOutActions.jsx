import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { useSignOut } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

const WAYS = {
  here: {
    path: '/auth/logout',
    get title() {
      return t('account.signOut');
    },
    get about() {
      return t('account.youWillNeedToSign');
    },
    get confirm() {
      return t('account.yesSignOut');
    },
    variant: 'primary',
  },
  everywhere: {
    path: '/auth/logout-all',
    get title() {
      return t('account.signOutOnAllDevices');
    },
    get about() {
      return t('account.youWillBeSignedOut');
    },
    get confirm() {
      return t('account.yesSignOutEverywhere');
    },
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
          {t('common.cancel')}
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
        {t('account.signOut2')}
      </Button>
      <Button
        variant="dangerSoft"
        size="sm"
        className="h-control whitespace-nowrap sm:flex-1"
        onClick={() => setWay('everywhere')}
      >
        <Icon name="shield_lock" size={20} />
        {t('account.signOutOnAllDevices2')}
      </Button>
      {way && <SignOutDialog way={way} onClose={() => setWay(null)} />}
    </div>
  );
}
