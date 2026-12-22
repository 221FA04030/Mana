import { Navigate } from 'react-router-dom';
import { Button, TextLink } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { AuthInput, EmailInput, MobileInput } from './AuthInput.jsx';
import { AuthHeading, Or, WithGoogle } from './AuthParts.jsx';
import { GenderSelector } from './GenderSelector.jsx';
import { PasswordField } from './PasswordField.jsx';
import { TermsField } from './TermsField.jsx';
import { useAuthOptions, useMe } from './useAuth.js';
import { useAuthForm } from './useAuthForm.js';

const NAMES = ['name', 'phone', 'email', 'gender', 'newPassword', 'confirm', 'terms'];
const toBody = ({ name, phone, email, gender, password }) => ({ name, phone, email, gender, password });

export function RegisterPage() {
  usePageTitle('Create your account');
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
        title="New accounts are closed for now"
        action={<Button to="/login">Sign in</Button>}
      >
        If you already have an account, you can still sign in.
      </StateCard>
    );

  return (
    <div className="flex flex-col gap-4">
      <AuthHeading title="Create Your Account">
        Join ManaTenali and be part of Tenali&apos;s local community.
      </AuthHeading>

      <FormError error={error} />
      <Form {...form} className="flex w-full flex-col gap-2.5">
        <AuthInput
          icon="person"
          label="Full Name"
          name="name"
          autoComplete="name"
          autoCapitalize="words"
          enterKeyHint="next"
          maxLength={60}
          error={problems.name}
        />
        <MobileInput autoComplete="tel" error={problems.phone} />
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
          label="Confirm Password"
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
          {isSending ? 'Creating account…' : 'Register Now'}
        </Button>
      </Form>

      <Or />
      <WithGoogle options={options} onCredential={onGoogle} />
      <p className="-mt-2 flex items-center justify-center gap-1.5 text-reading">
        Already have an account?{' '}
        <TextLink isTall isLeaf to={`/login${keepNext}`}>
          Sign In
        </TextLink>
      </p>
    </div>
  );
}
