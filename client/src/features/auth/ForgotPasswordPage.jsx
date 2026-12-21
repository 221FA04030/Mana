import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useAuthOptions } from './useAuth.js';

/**
 * Mana Tenali cannot email a reset link yet (the server has no mail service), so this page says so
 * plainly and points to what does work, rather than a form that pretends to send something.
 * /reset-password shows it too, so any old or guessed link still lands somewhere useful.
 */
export function ForgotPasswordPage() {
  usePageTitle('Forgot password');
  const hasGoogle = Boolean(useAuthOptions()?.googleClientId);
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <span className="mb-1 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-tile-green text-brand-green">
          <Icon name="lock_reset" size={24} />
        </span>
        <h1 className="font-display text-[26px] leading-tight font-bold text-brand-green-deep">
          Forgot your password?
        </h1>
        <p className="text-[14px] text-ink-muted">
          Mana Tenali can&apos;t send password reset emails yet. Here is how to get back in.
        </p>
      </div>
      <ul className="flex flex-col gap-3 text-[14px]">
        {hasGoogle && (
          <li className="flex gap-3 rounded-2xl bg-surface-soft p-3.5">
            <Icon name="key" size={20} className="mt-0.5 text-brand-green" />
            <span>
              <strong className="block">Is your email a Google account?</strong>
              Choose <strong>Continue with Google</strong> on the sign-in page. It signs you in to the same
              account without your password.
            </span>
          </li>
        )}
        <li className="flex gap-3 rounded-2xl bg-surface-soft p-3.5">
          <Icon name="mail" size={20} className="mt-0.5 text-brand-green" />
          <span>
            <strong className="block">Ask the Mana Tenali team</strong>
            Write to the team from the email address on your account, and they will help you sign in again.
          </span>
        </li>
      </ul>
      <Link to="/login" className={`${pillButton} flex h-12 items-center justify-center text-[15px]`}>
        Back to sign in
      </Link>
    </div>
  );
}
