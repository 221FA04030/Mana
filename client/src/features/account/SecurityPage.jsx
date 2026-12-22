import { AccountFrame } from './AccountFrame.jsx';
import { Devices, PasswordForm } from './security.jsx';

export const SecurityPage = () => (
  <AccountFrame title="Account & Security">
    {() => (
      <div className="grid items-start gap-4 lg:grid-cols-2">
        <PasswordForm />
        <Devices />
      </div>
    )}
  </AccountFrame>
);
