import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { AuthHeading } from './AuthParts.jsx';
import { ForgotPasswordPage } from './ForgotPasswordPage.jsx';
import { PasswordField } from './PasswordField.jsx';
import { findProblems } from './problems.js';
import { post } from './useAuth.js';
import { t } from '../../i18n/t.js';

/** Where the emailed link leads: /reset-password#token=… */
export function ResetPasswordPage() {
  const token = new URLSearchParams(useLocation().hash.slice(1)).get('token');
  return token ? <ChooseNew token={token} /> : <ForgotPasswordPage />; // an incomplete link: ask for one again
}

function ChooseNew({ token }) {
  usePageTitle(t('auth.chooseANewPassword'));
  const save = useMutation({ mutationFn: post('/auth/reset-password') });
  const [problems, setProblems] = useState({});

  function onSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const values = Object.fromEntries(new FormData(form));
    const found = findProblems(values, ['newPassword', 'confirm']);
    setProblems(found);
    const [first] = Object.keys(found);
    if (first) form.querySelector(`[name="${first}"]`).focus();
    else save.mutate({ token, password: values.password });
  }

  if (save.isSuccess)
    return (
      <div className="flex flex-col gap-4">
        <AuthHeading title={t('auth.passwordChanged')}>{t('auth.youAreSignedOutOn')}</AuthHeading>
        <Button to="/login" variant="leaf" size="xl" className="w-full">
          {t('auth.signIn')}
        </Button>
      </div>
    );

  return (
    <div className="flex flex-col gap-4">
      <AuthHeading title={t('auth.chooseANewPassword')}>{t('auth.thenSignInWithIt')}</AuthHeading>
      <FormError error={save.error} />
      <Form
        onSubmit={onSubmit}
        onInput={({ target }) => setProblems({ ...problems, [target.name]: undefined })}
        className="flex w-full flex-col gap-2.5"
      >
        <PasswordField
          size="lg"
          label={t('auth.newPassword')}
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
        <Button type="submit" variant="leaf" size="xl" isBusy={save.isPending} className="w-full">
          {save.isPending ? t('common.saving') : t('auth.saveNewPassword')}
        </Button>
      </Form>
      {save.isError && (
        <Button to="/forgot-password" variant="leafQuiet" size="xl" className="w-full">
          {t('auth.sendANewLink')}
        </Button>
      )}
    </div>
  );
}
