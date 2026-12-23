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

function PhotoPanel({ user }) {
  const canUpload = useAuthOptions()?.uploads;
  const change = useAvatarChange();
  return (
    <Panel title="Your photo">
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
              {change.isPending ? 'Saving…' : 'Change photo'}
            </AvatarPicker>
            {user.avatarUrl && (
              <Button variant="quiet" disabled={change.isPending} onClick={() => change.mutate(null)}>
                Remove photo
              </Button>
            )}
          </div>
        ) : (
          <p className="text-body text-ink-muted">Photos can&apos;t be changed right now.</p>
        )}
      </div>
      <FormError error={change.error} />
    </Panel>
  );
}

function DetailsPanel({ user }) {
  const { choose } = useLocality();
  const change = useAccountChange(saveProfile, 'Profile updated successfully!');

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
    <Panel title="Your details">
      <Form onSubmit={onSubmit}>
        <Field
          label="Your name"
          name="name"
          autoComplete="name"
          maxLength={60}
          defaultValue={user.name}
          error={change.error?.fields?.name}
        />
        <div className="text-body">
          <p className="font-bold">Email</p>
          <p className="break-words">{user.email}</p>
          <p className="text-small text-ink-muted">
            You sign in with this email. It can&apos;t be changed here.
          </p>
        </div>
        <LocalitySelect label="Your locality" defaultValue={user.locality} emptyLabel="Not set" />
        <FormError error={change.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" isBusy={change.isPending}>
            {change.isPending ? 'Saving…' : 'Save'}
          </Button>
          <span role="status" className="text-small font-semibold text-brand-green-dark">
            {change.isSuccess && 'Saved'}
          </span>
        </div>
      </Form>
    </Panel>
  );
}

export const EditProfilePage = () => (
  <AccountFrame title="Personal Information">
    {(user) => (
      <div className="flex max-w-form flex-col gap-4">
        <PhotoPanel user={user} />
        <DetailsPanel user={user} />
      </div>
    )}
  </AccountFrame>
);
