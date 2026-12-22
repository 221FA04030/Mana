import { Button } from '../../components/Button.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { IconTile } from '../../components/IconTile.jsx';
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
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <span className="mb-1 lg:hidden">
          <IconTile icon="lock_reset" tile="green" />
        </span>
        <PageHeading size="lg">Forgot your password?</PageHeading>
        <p className="text-reading text-ink-muted">
          Mana Tenali can&apos;t send password reset emails yet. Here is how to get back in.
        </p>
      </div>
      <ul className="flex flex-col gap-3 text-reading">
        {hasGoogle && (
          <li className="flex gap-3 rounded-card bg-surface-soft p-3.5">
            <Icon name="key" size={20} className="mt-0.5 text-brand-green" />
            <span>
              <strong className="block">Is your email a Google account?</strong>
              Choose <strong>Continue with Google</strong> on the sign-in page. It signs you in to the same
              account without your password.
            </span>
          </li>
        )}
        <li className="flex gap-3 rounded-card bg-surface-soft p-3.5">
          <Icon name="mail" size={20} className="mt-0.5 text-brand-green" />
          <span>
            <strong className="block">Ask the Mana Tenali team</strong>
            Write to the team from the email address on your account, and they will help you sign in again.
          </span>
        </li>
      </ul>
      <Button to="/login" size="xl" className="w-full">
        Back to sign in
      </Button>
    </div>
  );
}
