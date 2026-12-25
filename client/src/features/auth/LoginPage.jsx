import { Navigate } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EmailInput } from './AuthInput.jsx';
import { AuthHeading, Or, WithGoogle } from './AuthParts.jsx';
import { PasswordField } from './PasswordField.jsx';
import { useAuthOptions, useMe } from './useAuth.js';
import { useAuthForm } from './useAuthForm.js';
import { t } from '../../i18n/t.js';

/** Signing in: the first page anyone not signed in sees. */
export function LoginPage() {
  usePageTitle(t('common.signIn'));
  const { user } = useMe();
  const options = useAuthOptions();
  const { next, keepNext, problems, error, isSending, isBusy, form, onGoogle } = useAuthForm({
    path: '/auth/login',
    names: ['email', 'password'],
    toBody: ({ email, password, remember }) => ({ email, password, remember: Boolean(remember) }),
  });

  // Already signed in (or just now): go where they were headed, Home unless they came from elsewhere.
  if (user) return <Navigate to={next} replace />;

  return (
    <div className="flex flex-col gap-4">
      <AuthHeading
        title={
          <>
            {t('auth.welcomeBack')} <span aria-hidden="true">👋</span>
          </>
        }
      >
        {t('auth.signInToContinueTo')}
      </AuthHeading>

      <FormError error={error} />
      <Form {...form} className="flex w-full flex-col gap-3">
        <EmailInput autoComplete="username" error={problems.email} />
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
            {t('auth.rememberMe')}
          </label>
          <TextLink isTall isLeaf to="/forgot-password">
            {t('auth.forgotPassword2')}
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
          {isSending ? t('auth.signingIn') : t('auth.signIn')}
          {!isSending && <Icon name="arrow_forward" />}
        </Button>
      </Form>

      <Or />
      <div className="flex flex-col gap-3">
        {options?.registration !== false && (
          <Button to={`/signup${keepNext}`} variant="leafQuiet" size="xl" className="w-full">
            <Icon name="person_add" />
            {t('auth.createANewAccount')}
          </Button>
        )}
        <WithGoogle options={options} onCredential={onGoogle} />
      </div>
      <p className="flex flex-wrap justify-center gap-x-4 text-body">
        <TextLink isTall isLeaf to="/privacy">
          {t('legal.privacyPolicy')}
        </TextLink>
        <TextLink isTall isLeaf to="/terms">
          {t('auth.termsAndConditions')}
        </TextLink>
      </p>
    </div>
  );
}
