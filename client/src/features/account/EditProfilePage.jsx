import { useLocality } from '../../app/LocalityContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { Panel } from '../../components/Panel.jsx';
import { Photo } from '../../components/Photo.jsx';
import { useAccountChange, useAuthOptions } from '../auth/useAuth.js';
import { AccountFrame } from './AccountFrame.jsx';
import { AvatarPicker } from './AvatarPicker.jsx';
import { saveProfile, useAvatarChange } from './useProfile.js';
import { t } from '../../i18n/t.js';

function PhotoPanel({ user }) {
  const canUpload = useAuthOptions()?.uploads;
  const change = useAvatarChange();
  return (
    <Panel title={t('account.yourPhoto')}>
      <div className="flex items-center gap-4">
        <Photo
          src={user.avatarUrl}
          alt=""
          icon="person_fill"
          tile="green"
          className="h-16 w-16 rounded-full"
        />
        {canUpload ? (
          <div className="flex flex-wrap gap-2">
            <AvatarPicker as={Button} variant="quiet" isBusy={change.isPending} onChoose={change.mutate}>
              {change.isPending ? t('common.saving') : t('account.changePhoto')}
            </AvatarPicker>
            {user.avatarUrl && (
              <Button variant="quiet" disabled={change.isPending} onClick={() => change.mutate(null)}>
                {t('account.removePhoto')}
              </Button>
            )}
          </div>
        ) : (
          <p className="text-body text-ink-muted">{t('account.photosCantBeChangedRight')}</p>
        )}
      </div>
      <FormError error={change.error} />
    </Panel>
  );
}

function DetailsPanel({ user }) {
  const { choose } = useLocality();
  const change = useAccountChange(saveProfile, t('account.profileUpdatedSuccessfully'));

  function onSubmit(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const locality = form.get('locality') || null;
    change.mutate(
      { name: form.get('name'), locality },
      { onSuccess: () => locality && choose(locality) }, // Home follows where you live
    );
  }

  return (
    <Panel title={t('common.yourDetails')}>
      <Form onSubmit={onSubmit}>
        <Field
          label={t('account.yourName')}
          name="name"
          autoComplete="name"
          maxLength={60}
          defaultValue={user.name}
          error={change.error?.fields?.name}
        />
        <div className="text-body">
          <p className="font-bold">{t('common.email')}</p>
          <p className="break-words">{user.email}</p>
          <p className="text-small text-ink-muted">{t('account.youSignInWithThis')}</p>
        </div>
        <LocalitySelect
          label={t('account.yourLocality')}
          defaultValue={user.locality}
          emptyLabel={t('common.notSet')}
        />
        <FormError error={change.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" isBusy={change.isPending}>
            {change.isPending ? t('common.saving') : t('common.save')}
          </Button>
          <span role="status" className="text-small font-semibold text-brand-green-dark">
            {change.isSuccess && t('common.saved')}
          </span>
        </div>
      </Form>
    </Panel>
  );
}

export const EditProfilePage = () => (
  <AccountFrame title={t('account.personalInformation')}>
    {(user) => (
      <div className="flex max-w-form flex-col gap-4">
        <PhotoPanel user={user} />
        <DetailsPanel user={user} />
      </div>
    )}
  </AccountFrame>
);
