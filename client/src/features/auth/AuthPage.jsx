import { Navigate, useSearchParams } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { GoogleButton } from './GoogleButton.jsx';
import { PasswordField } from './PasswordField.jsx';
import { safeNext } from './safeNext.js';
import { post, useAccountChange, useAuthOptions, useMe } from './useAuth.js';

const TAGLINE = 'Your city, your community, everything local in one place.';

const MODES = {
  login: {
    pageTitle: 'Sign in',
    heading: 'Welcome to Mana Tenali',
    path: '/auth/login',
    submit: 'Sign in',
    busy: 'Signing in…',
    other: { to: '/signup', ask: 'New to Mana Tenali?', label: 'Create an account' },
  },
  signup: {
    pageTitle: 'Create your account',
    heading: 'Create your account',
    path: '/auth/register',
    submit: 'Create account',
    busy: 'Creating account…',
    other: { to: '/login', ask: 'Already have an account?', label: 'Sign in' },
  },
};

/** Signing in and creating an account: the first page anyone not signed in sees. */
export function AuthPage({ mode }) {
  const { pageTitle, heading, path, submit, busy, other } = MODES[mode];
  usePageTitle(pageTitle);
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { user } = useMe();
  const options = useAuthOptions();
  const withEmail = useAccountChange(post(path));
  const withGoogle = useAccountChange(post('/auth/google'));

  // Already signed in (or just now): go where they were headed, Home unless they came from elsewhere.
  if (user) return <Navigate to={next} replace />;

  const isSignup = mode === 'signup';
  const fields = withEmail.error?.fields ?? {};
  const isBusy = withEmail.isPending || withGoogle.isPending;
  const keepNext = next === '/' ? '' : `?next=${encodeURIComponent(next)}`;

  function onSubmit(event) {
    event.preventDefault();
    withGoogle.reset();
    const form = new FormData(event.currentTarget);
    const body = Object.fromEntries(form);
    if (!isSignup) body.remember = form.has('remember');
    withEmail.mutate(body);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <PageHeading>{heading}</PageHeading>
        <p className="text-reading text-ink-muted">{TAGLINE}</p>
      </div>

      <FormError error={withEmail.error ?? withGoogle.error} />
      <Form onSubmit={onSubmit}>
        {isSignup && (
          <Field label="Your name" name="name" autoComplete="name" maxLength={60} error={fields.name} />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          maxLength={254}
          error={fields.email}
        />
        <PasswordField
          name="password"
          maxLength={128}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          hint={isSignup ? 'At least 8 characters' : undefined}
          error={fields.password}
        />
        {!isSignup && (
          <div className="flex items-center justify-between gap-3 text-body">
            <label className="flex items-center gap-2 font-semibold">
              <input name="remember" type="checkbox" defaultChecked className="h-4 w-4" />
              Remember me
            </label>
            <TextLink to="/forgot-password">Forgot password?</TextLink>
          </div>
        )}
        <Button type="submit" disabled={isBusy} size="lg" className="mt-1">
          {isBusy ? busy : submit}
        </Button>
      </Form>

      {options?.googleClientId && (
        <>
          <p className="flex items-center gap-3 text-small text-ink-muted before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">
            or
          </p>
          <GoogleButton
            clientId={options.googleClientId}
            onCredential={(credential) => {
              withEmail.reset();
              withGoogle.mutate({ credential });
            }}
          />
        </>
      )}

      <p className="text-center text-reading text-ink-muted">
        {other.ask} <TextLink to={`${other.to}${keepNext}`}>{other.label}</TextLink>
      </p>
    </div>
  );
}
