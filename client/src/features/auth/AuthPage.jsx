import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { PageHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { IconTile } from '../../components/IconTile.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { GoogleButton } from './GoogleButton.jsx';
import { PasswordField } from './PasswordField.jsx';
import { findProblems } from './problems.js';
import { safeNext } from './safeNext.js';
import { post, useAccountChange, useAuthOptions, useMe } from './useAuth.js';

const MODES = {
  login: {
    pageTitle: 'Sign in',
    heading: 'Welcome to Mana Tenali',
    about: "Sign in to see what's happening around town.",
    path: '/auth/login',
    submit: 'Sign in',
    busy: 'Signing in…',
    other: { to: '/signup', ask: 'New to Mana Tenali?', label: 'Create an account' },
  },
  signup: {
    pageTitle: 'Create your account',
    heading: 'Join your local community',
    about: 'Create an account to post, sell what you no longer need and save the places you like.',
    path: '/auth/register',
    submit: 'Create account',
    busy: 'Creating account…',
    other: { to: '/login', ask: 'Already have an account?', label: 'Sign in' },
  },
};

/** Signing in and creating an account: the first page anyone not signed in sees. */
export function AuthPage({ mode }) {
  const { pageTitle, heading, about, path, submit, busy, other } = MODES[mode];
  usePageTitle(pageTitle);
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { user } = useMe();
  const options = useAuthOptions();
  const withEmail = useAccountChange(post(path));
  const withGoogle = useAccountChange(post('/auth/google'));
  const [problems, setProblems] = useState({}); // by field: found here, or by the server

  // Already signed in (or just now): go where they were headed, Home unless they came from elsewhere.
  if (user) return <Navigate to={next} replace />;

  const isSignup = mode === 'signup';
  const isClosed = options?.registration === false;
  if (isSignup && isClosed)
    return (
      <StateCard
        isPage
        icon="lock"
        title="New accounts are closed for now"
        action={<Button to="/login">Sign in</Button>}
      >
        If you already have an account, you can still sign in.
      </StateCard>
    );
  const isBusy = withEmail.isPending || withGoogle.isPending;
  const keepNext = next === '/' ? '' : `?next=${encodeURIComponent(next)}`;

  function onSubmit(event) {
    event.preventDefault();
    withGoogle.reset();
    const form = event.currentTarget;
    const data = new FormData(form);
    const body = Object.fromEntries(data);
    if (!isSignup) body.remember = data.has('remember');

    const show = (found) => {
      setProblems(found);
      form.elements[Object.keys(found)[0]]?.focus();
    };
    const found = findProblems(body, isSignup);
    show(found);
    if (Object.keys(found).length) withEmail.reset();
    else withEmail.mutate(body, { onError: ({ fields }) => show(fields ?? {}) });
  }

  /** Correcting a field takes its message away. */
  const onInput = ({ target }) =>
    problems[target.name] && setProblems({ ...problems, [target.name]: undefined });

  return (
    <div className="flex flex-col gap-6 max-md:flex-1">
      <div className="flex flex-col gap-2">
        <span className="mb-2 lg:hidden">
          <IconTile icon="location_on" tile="green" />
        </span>
        <PageHeading size="lg">{heading}</PageHeading>
        <p className="text-reading leading-relaxed text-balance text-ink-muted max-lg:text-lead lg:text-wrap">
          {about}
        </p>
      </div>

      <FormError error={withEmail.error ?? withGoogle.error} />
      <Form onSubmit={onSubmit} onInput={onInput} className="flex w-full flex-col gap-4">
        {isSignup && (
          <Field
            size="lg"
            label="Your name"
            name="name"
            autoComplete="name"
            autoCapitalize="words"
            maxLength={60}
            error={problems.name}
          />
        )}
        <Field
          size="lg"
          label="Email"
          name="email"
          type="email"
          inputMode="email"
          autoComplete="email"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          maxLength={254}
          error={problems.email}
        />
        <PasswordField
          size="lg"
          name="password"
          enterKeyHint="go"
          maxLength={128}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          isNew={isSignup}
          error={problems.password}
        />
        {!isSignup && (
          <div className="-my-1 flex flex-wrap items-center justify-between gap-x-3 text-reading">
            <label className="flex min-h-control items-center gap-2.5 font-semibold">
              <input name="remember" type="checkbox" defaultChecked className="h-5 w-5" />
              Remember me
            </label>
            <TextLink isTall to="/forgot-password">
              Forgot password?
            </TextLink>
          </div>
        )}
        <Button
          type="submit"
          size="xl"
          isBusy={withEmail.isPending}
          disabled={isBusy}
          className="mt-1 w-full"
        >
          {withEmail.isPending ? busy : submit}
        </Button>
        {isSignup && (
          <p className="flex items-center justify-center gap-1.5 text-small text-ink-muted">
            <Icon name="lock" size={16} />
            Your email is never shown to other members.
          </p>
        )}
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
              setProblems({});
              withGoogle.mutate({ credential });
            }}
          />
        </>
      )}

      {!isClosed && (
        <p className="border-t border-border pt-6 text-center max-lg:flex max-lg:items-center max-lg:justify-center max-lg:gap-1 max-lg:pt-2 max-md:mt-auto text-reading text-ink-muted">
          {other.ask}{' '}
          <TextLink isTall to={`${other.to}${keepNext}`}>
            {other.label}
          </TextLink>
        </p>
      )}
    </div>
  );
}
