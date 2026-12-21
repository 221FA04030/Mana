import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { Field, FormError } from '../../components/Field.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { GoogleButton } from './GoogleButton.jsx';
import { safeNext } from './safeNext.js';
import { post, useAccountChange, useAuthOptions, useMe } from './useAuth.js';

const MODES = {
  login: {
    title: 'Sign in',
    path: '/auth/login',
    submit: 'Sign in',
    busy: 'Signing in…',
    other: { to: '/signup', ask: 'New to Mana Tenali?', label: 'Create an account' },
  },
  signup: {
    title: 'Create your account',
    path: '/auth/register',
    submit: 'Create account',
    busy: 'Creating account…',
    other: { to: '/login', ask: 'Already have an account?', label: 'Sign in' },
  },
};

export function AuthPage({ mode }) {
  const { title, path, submit, busy, other } = MODES[mode];
  usePageTitle(title);
  const [params] = useSearchParams();
  const next = safeNext(params.get('next'));
  const { user } = useMe();
  const options = useAuthOptions();
  const withEmail = useAccountChange(post(path));
  const withGoogle = useAccountChange(post('/auth/google'));

  if (user) return <Navigate to={next} replace />;

  const isSignup = mode === 'signup';
  const fields = withEmail.error?.fields ?? {};
  const isBusy = withEmail.isPending || withGoogle.isPending;

  function onSubmit(event) {
    event.preventDefault();
    withGoogle.reset();
    withEmail.mutate(Object.fromEntries(new FormData(event.currentTarget)));
  }

  return (
    <div className="mx-auto flex w-full max-w-sm flex-col gap-4 px-4 pt-4">
      <h1 className="text-[20px] font-extrabold">{title}</h1>
      {options?.googleClientId && (
        <>
          <GoogleButton
            clientId={options.googleClientId}
            onCredential={(credential) => {
              withEmail.reset();
              withGoogle.mutate({ credential });
            }}
          />
          <p className="text-center text-[12px] text-ink-muted">or use your email</p>
        </>
      )}
      <FormError error={withEmail.error ?? withGoogle.error} />
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        {isSignup && (
          <Field label="Your name" name="name" autoComplete="name" maxLength={60} error={fields.name} />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          maxLength={254}
          error={fields.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          maxLength={128}
          autoComplete={isSignup ? 'new-password' : 'current-password'}
          hint={isSignup ? 'At least 8 characters' : undefined}
          error={fields.password}
        />
        <button type="submit" disabled={isBusy} className={`${pillButton} h-11 disabled:opacity-60`}>
          {isBusy ? busy : submit}
        </button>
      </form>
      <p className="text-center text-[13px] text-ink-muted">
        {other.ask}{' '}
        <Link to={`${other.to}?next=${encodeURIComponent(next)}`} className="font-bold text-brand-green">
          {other.label}
        </Link>
      </p>
    </div>
  );
}
