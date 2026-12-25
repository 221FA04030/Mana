import { AccountFrame } from './AccountFrame.jsx';
import { BlockedPeople } from '../people/blocking.jsx';
import { DeleteAccount } from './DeleteAccount.jsx';
import { Devices, PasswordForm } from './security.jsx';
import { t } from '../../i18n/t.js';

export const SecurityPage = () => (
  <AccountFrame title={t('settings.security')}>
    {() => (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <PasswordForm />
        <Devices />
        <BlockedPeople />
        <DeleteAccount />
      </div>
    )}
  </AccountFrame>
);
