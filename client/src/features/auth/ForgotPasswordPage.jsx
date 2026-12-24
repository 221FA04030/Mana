import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { Button } from '../../components/Button.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EmailInput } from './AuthInput.jsx';
import { AuthHeading } from './AuthParts.jsx';
import { findProblems } from './problems.js';
import { post, useAuthOptions } from './useAuth.js';
import { t } from '../../i18n/t.js';

/** Asks for the email and says a link is on its way: the same words whether or not it has an account. */
function AskForLink() {
  const send = useMutation({ mutationFn: post('/auth/forgot-password') });
  const [problem, setProblem] = useState();
  const [email, setEmail] = useState('');

  function onSubmit(event) {
    event.preventDefault();
    const found = findProblems({ email }, ['email']).email;
    setProblem(found);
    if (found) event.currentTarget.querySelector('[name="email"]').focus();
    else send.mutate({ email }, { onError: ({ fields }) => setProblem(fields?.email) });
  }

  return (
    <div className="flex flex-col gap-4">
      <AuthHeading title={t('auth.forgotYourPassword')}>
        {send.isSuccess ? t('auth.checkYourEmail') : t('auth.enterYourEmailAndWe')}
      </AuthHeading>
      {send.isSuccess ? (
        <Notice tone="green" role="status">
          {t('auth.ifEmailHasAManatenali', { email: email.trim() })}
        </Notice>
      ) : (
        <>
          <FormError error={problem ? null : send.error} />
          <Form onSubmit={onSubmit} className="flex w-full flex-col gap-3">
            <EmailInput
              autoComplete="email"
              enterKeyHint="send"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                setProblem(undefined);
              }}
              error={problem}
            />
            <Button type="submit" variant="leaf" size="xl" isBusy={send.isPending} className="w-full">
              {send.isPending ? t('auth.sending') : t('auth.sendResetLink')}
            </Button>
          </Form>
        </>
      )}
      <Button to="/login" variant="leafQuiet" size="xl" className="w-full">
        {t('auth.backToSignIn')}
      </Button>
    </div>
  );
}

/** The server has no email service set up: say so plainly, and point to what does work. */
function NoEmail() {
  const hasGoogle = Boolean(useAuthOptions()?.googleClientId);
  return (
    <div className="flex flex-col gap-6">
      <AuthHeading title={t('auth.forgotYourPassword')}>
        {t('auth.manatenaliCantSendPasswordReset')}
      </AuthHeading>
      <ul className="flex flex-col gap-3 text-reading">
        {hasGoogle && (
          <li className="flex gap-3 rounded-card bg-surface-soft p-3.5">
            <Icon name="key" size={20} className="mt-0.5 text-brand-green" />
            <span>
              <strong className="block">{t('auth.isYourEmailAGoogle')}</strong>
              {t('auth.onSignInChoose')} <strong>{t('auth.continueWithGoogle')}</strong>{' '}
              {t('auth.onTheSignInPage')}
            </span>
          </li>
        )}
        <li className="flex gap-3 rounded-card bg-surface-soft p-3.5">
          <Icon name="mail" size={20} className="mt-0.5 text-brand-green" />
          <span>
            <strong className="block">{t('auth.askTheManatenaliTeam')}</strong>
            {t('auth.writeToTheTeamFrom')}
          </span>
        </li>
      </ul>
      <Button to="/login" variant="leaf" size="xl" className="w-full">
        {t('auth.backToSignIn')}
      </Button>
    </div>
  );
}

export function ForgotPasswordPage() {
  usePageTitle(t('auth.forgotPassword'));
  return useAuthOptions()?.passwordReset === false ? <NoEmail /> : <AskForLink />;
}
