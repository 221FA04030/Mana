import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EmailInput, MobileInput } from './AuthInput.jsx';
import { AuthHeading, Or, WithGoogle } from './AuthParts.jsx';
import { PasswordField } from './PasswordField.jsx';
import { useAuthOptions, useMe } from './useAuth.js';
import { useAuthForm } from './useAuthForm.js';

/** Signing in: the first page anyone not signed in sees. */
export function LoginPage() {
  usePageTitle('Sign in');
  const { user } = useMe();
  const options = useAuthOptions();
  // Accounts from before mobile numbers were asked for, and Google's, have only an email.
  const [isByEmail, setByEmail] = useState(false);
  const { next, keepNext, problems, error, isSending, isBusy, form, startAgain, onGoogle } = useAuthForm({
    path: '/auth/login',
    names: [isByEmail ? 'email' : 'phone', 'password'],
    toBody: ({ remember, ...who }) => ({ ...who, remember: Boolean(remember) }),
  });

  // Already signed in (or just now): go where they were headed, Home unless they came from elsewhere.
  if (user) return <Navigate to={next} replace />;

  const Who = isByEmail ? EmailInput : MobileInput;
  return (
    <div className="flex flex-col gap-4">
      <AuthHeading
        title={
          <>
            Welcome Back <span aria-hidden="true">👋</span>
          </>
        }
      >
        Sign in to continue to ManaTenali.
      </AuthHeading>

      <FormError error={error} />
      <Form {...form} className="flex w-full flex-col gap-3">
        <Who key={isByEmail} autoComplete="username" error={problems.email ?? problems.phone} />
        <PasswordField
          size="lg"
          name="password"
          enterKeyHint="go"
          maxLength={128}
          autoComplete="current-password"
          error={problems.password}
        />
        <div className="-my-1 flex flex-wrap items-center justify-between gap-x-3 text-reading">
          <label className="flex min-h-control items-center gap-2.5 font-semibold">
            <input name="remember" type="checkbox" defaultChecked className="h-5 w-5 accent-leaf" />
            Remember me
          </label>
          <TextLink isTall isLeaf to="/forgot-password">
            Forgot Password?
          </TextLink>
        </div>
        <Button
          type="submit"
          variant="leaf"
          size="xl"
          isBusy={isSending}
          disabled={isBusy}
          className="w-full"
        >
          {isSending ? 'Signing in…' : 'Sign In'}
          {!isSending && <Icon name="arrow_forward" />}
        </Button>
      </Form>

      <Or />
      <div className="flex flex-col gap-3">
        {options?.registration !== false && (
          <Button to={`/signup${keepNext}`} variant="leafQuiet" size="xl" className="w-full">
            <Icon name="person_add" />
            Create a New Account
          </Button>
        )}
        <WithGoogle options={options} onCredential={onGoogle} />
        <Button
          variant="text"
          className="self-center"
          onClick={() => {
            startAgain();
            setByEmail(!isByEmail);
          }}
        >
          {isByEmail ? 'Use my mobile number instead' : 'Use my email instead'}
        </Button>
      </div>
    </div>
  );
}
