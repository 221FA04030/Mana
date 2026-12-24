import { Navigate } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { AuthInput, EmailInput } from './AuthInput.jsx';
import { AuthHeading, Or, WithGoogle } from './AuthParts.jsx';
import { GenderSelector } from './GenderSelector.jsx';
import { PasswordField } from './PasswordField.jsx';
import { TermsField } from './TermsField.jsx';
import { useAuthOptions, useMe } from './useAuth.js';
import { useAuthForm } from './useAuthForm.js';
import { t } from '../../i18n/t.js';

const NAMES = ['name', 'email', 'gender', 'newPassword', 'confirm', 'terms'];
const toBody = ({ name, email, gender, password }) => ({ name, email, gender, password });

export function RegisterPage() {
  usePageTitle(t('auth.createYourAccount'));
  const { user } = useMe();
  const options = useAuthOptions();
  const { next, keepNext, problems, error, isSending, isBusy, form, onGoogle } = useAuthForm({
    path: '/auth/register',
    names: NAMES,
    toBody,
  });

  if (user) return <Navigate to={next} replace />;
  if (options?.registration === false)
    return (
      <StateCard
        isPage
        icon="lock"
        title={t('auth.newAccountsAreClosedFor')}
        action={<Button to="/login">{t('common.signIn')}</Button>}
      >
        {t('auth.ifYouAlreadyHaveAn')}
      </StateCard>
    );

  return (
    <div className="flex flex-col gap-4">
      <AuthHeading title={t('auth.createYourAccount2')}>{t('auth.joinManatenaliAndBePart')}</AuthHeading>

      <FormError error={error} />
      <Form {...form} className="flex w-full flex-col gap-2.5">
        <AuthInput
          icon="person"
          label={t('auth.fullName')}
          name="name"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={60}
          error={problems.name}
        />
        <EmailInput autoComplete="email" error={problems.email} />
        <GenderSelector error={problems.gender} />
        <PasswordField
          size="lg"
          name="password"
          enterKeyHint="next"
          maxLength={128}
          autoComplete="new-password"
          isNew
          error={problems.password}
        />
        <PasswordField
          size="lg"
          label={t('auth.confirmPassword')}
          name="confirm"
          enterKeyHint="go"
          maxLength={128}
          autoComplete="new-password"
          error={problems.confirm}
        />
        <TermsField error={problems.terms} />
        <Button
          type="submit"
          variant="leaf"
          size="xl"
          isBusy={isSending}
          disabled={isBusy}
          className="w-full"
        >
          {isSending ? t('auth.creatingAccount') : t('auth.registerNow')}
        </Button>
      </Form>

      <Or />
      <WithGoogle options={options} onCredential={onGoogle} />
      <p className="-mt-2 flex items-center justify-center gap-1.5 text-reading">
        {t('auth.alreadyHaveAnAccount')}{' '}
        <TextLink isTall isLeaf to={`/login${keepNext}`}>
          {t('auth.signIn')}
        </TextLink>
      </p>
    </div>
  );
}
