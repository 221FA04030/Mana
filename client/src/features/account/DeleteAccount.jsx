import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Form, FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Panel } from '../../components/Panel.jsx';
import { PasswordField } from '../auth/PasswordField.jsx';
import { useDeleteAccount } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

function DeleteDialog({ onClose }) {
  const remove = useDeleteAccount();
  function onSubmit(event) {
    event.preventDefault();
    if (!remove.isPending) remove.mutate(new FormData(event.currentTarget).get('password'));
  }
  return (
    <Dialog title={t('account.deleteAccountQuestion')} onClose={onClose}>
      <p className="text-body text-ink-muted">{t('account.everythingGoesForGood')}</p>
      <Form onSubmit={onSubmit}>
        <PasswordField
          label={t('auth.password')}
          name="password"
          maxLength={128}
          autoComplete="current-password"
          error={remove.error?.fields?.password}
        />
        <FormError error={remove.error} />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="quiet" disabled={remove.isPending} onClick={onClose}>
            {t('common.cancel')}
          </Button>
          <Button type="submit" variant="danger" isBusy={remove.isPending}>
            {t('account.yesDeleteMyAccount')}
          </Button>
        </div>
      </Form>
    </Dialog>
  );
}

/** Leaving for good. Google Play asks for this in every app where people can make an account. */
export function DeleteAccount() {
  const [isAsking, setAsking] = useState(false);
  const { hash } = useLocation();
  const button = useRef(null);
  // The page for the app stores links here, past the other parts of Account & Security.
  useEffect(() => {
    if (hash === '#delete-account') button.current?.scrollIntoView({ block: 'center' });
  }, [hash]);
  return (
    <Panel title={t('account.deleteAccount')} about={t('account.yourProfileAndEverything')}>
      <Button
        ref={button}
        variant="dangerSoft"
        aria-haspopup="dialog"
        className="self-start"
        onClick={() => setAsking(true)}
      >
        <Icon name="delete" size={18} />
        {t('account.deleteMyAccount')}
      </Button>
      {isAsking && <DeleteDialog onClose={() => setAsking(false)} />}
    </Panel>
  );
}
