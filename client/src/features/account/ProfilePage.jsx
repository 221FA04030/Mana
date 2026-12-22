import { useRef } from 'react';
import { useLocality } from '../../app/LocalityContext.jsx';
import { Button } from '../../components/Button.jsx';
import { Field, Form, FormError } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { Photo } from '../../components/Photo.jsx';
import { cardClass } from '../../components/surfaces.js';
import { apiSend } from '../../lib/api.js';
import { isStaff } from '../../lib/access.js';
import { uploadPhoto } from '../../lib/uploadPhoto.js';
import { useAccountChange, useAuthOptions, useSignOut } from '../auth/useAuth.js';
import { SignedIn } from './SignedIn.jsx';

const card = `p-4 ${cardClass}`;

const saveProfile = (changes) => apiSend('PATCH', '/users/me', changes);

function Avatar({ user }) {
  const options = useAuthOptions();
  const input = useRef(null);
  const change = useAccountChange(async (file) =>
    saveProfile({ avatarId: file && (await uploadPhoto(file, 'avatar')) }),
  );

  function onChoose(event) {
    const [file] = event.target.files;
    event.target.value = ''; // choosing the same photo again should work
    if (file) change.mutate(file);
  }

  return (
    <div className={`${card} flex flex-col gap-3`}>
      <div className="flex items-center gap-3">
        <Photo
          src={user.avatarUrl}
          alt=""
          icon="person_fill"
          tile="green"
          className="h-16 w-16 rounded-full"
        />
        <div className="min-w-0">
          <p className="truncate text-lead font-extrabold">{user.name}</p>
          <p className="truncate text-small text-ink-muted">{user.email}</p>
        </div>
      </div>
      {options?.uploads && (
        <div className="flex flex-wrap gap-2">
          <input
            ref={input}
            type="file"
            accept="image/*"
            hidden
            aria-label="Profile photo"
            onChange={onChoose}
          />
          <Button disabled={change.isPending} onClick={() => input.current.click()} variant="quiet">
            {change.isPending ? 'Saving…' : 'Change photo'}
          </Button>
          {user.avatarUrl && (
            <Button disabled={change.isPending} onClick={() => change.mutate(null)} variant="quiet">
              Remove photo
            </Button>
          )}
        </div>
      )}
      <FormError error={change.error} />
    </div>
  );
}

function DetailsForm({ user }) {
  const { choose } = useLocality();
  const change = useAccountChange(saveProfile);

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
    <div className={card}>
      <Form onSubmit={onSubmit}>
        <Field
          label="Your name"
          name="name"
          autoComplete="name"
          maxLength={60}
          defaultValue={user.name}
          error={change.error?.fields?.name}
        />
        <LocalitySelect label="Your locality" defaultValue={user.locality} emptyLabel="Not set" />
        <FormError error={change.error} />
        <div className="flex items-center gap-3">
          <Button type="submit" disabled={change.isPending}>
            {change.isPending ? 'Saving…' : 'Save'}
          </Button>
          <span role="status" className="text-small font-semibold text-brand-green-dark">
            {change.isSuccess && 'Saved'}
          </span>
        </div>
      </Form>
    </div>
  );
}

function SignOut() {
  const here = useSignOut('/auth/logout');
  const everywhere = useSignOut('/auth/logout-all');
  const isBusy = here.isPending || everywhere.isPending;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <Button disabled={isBusy} onClick={() => here.mutate()} variant="quiet">
          Sign out
        </Button>
        <Button disabled={isBusy} onClick={() => everywhere.mutate()} variant="quiet">
          Sign out on all devices
        </Button>
      </div>
      <FormError error={here.error ?? everywhere.error} />
    </div>
  );
}

export function ProfilePage() {
  return (
    <SignedIn title="Profile" icon="person" reason="Sign in to see your profile.">
      {(user) => (
        <div className="flex max-w-form flex-col gap-3">
          <Avatar user={user} />
          <Button to="/activity" variant="quiet" className="self-start">
            Your activity
          </Button>
          {isStaff(user) && (
            <Button to="/admin" variant="soft" className="self-start">
              Open the admin dashboard
            </Button>
          )}
          <DetailsForm user={user} />
          <SignOut />
        </div>
      )}
    </SignedIn>
  );
}
