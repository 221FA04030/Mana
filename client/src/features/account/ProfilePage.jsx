import { useRef } from 'react';
import { useLocality } from '../../app/LocalityContext.jsx';
import { Field, FormError, inputClass } from '../../components/Field.jsx';
import { Photo } from '../../components/Photo.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { ALL_TENALI, LOCALITIES } from '../../config/localities.js';
import { apiSend } from '../../lib/api.js';
import { uploadPhoto } from '../../lib/uploadPhoto.js';
import { useAccountChange, useAuthOptions } from '../auth/useAuth.js';
import { SignedIn } from './SignedIn.jsx';

const card = 'rounded-2xl border border-border bg-surface p-4 shadow-xs';
const quietButton =
  'rounded-full border border-border px-4 py-2 text-[13px] font-bold hover:bg-surface-soft disabled:opacity-60';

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
          <p className="truncate text-[15px] font-extrabold">{user.name}</p>
          <p className="truncate text-[12px] text-ink-muted">{user.email}</p>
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
          <button
            type="button"
            disabled={change.isPending}
            onClick={() => input.current.click()}
            className={quietButton}
          >
            {change.isPending ? 'Saving…' : 'Change photo'}
          </button>
          {user.avatarUrl && (
            <button
              type="button"
              disabled={change.isPending}
              onClick={() => change.mutate(null)}
              className={quietButton}
            >
              Remove photo
            </button>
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
    <form noValidate onSubmit={onSubmit} className={`${card} flex flex-col gap-3`}>
      <Field
        label="Your name"
        name="name"
        autoComplete="name"
        maxLength={60}
        defaultValue={user.name}
        error={change.error?.fields?.name}
      />
      <label className="flex flex-col gap-1 text-[13px] font-bold">
        Your locality
        <select name="locality" defaultValue={user.locality ?? ''} className={`${inputClass} font-normal`}>
          <option value="">Not set</option>
          {LOCALITIES.filter((name) => name !== ALL_TENALI).map((name) => (
            <option key={name}>{name}</option>
          ))}
        </select>
      </label>
      <FormError error={change.error} />
      <div className="flex items-center gap-3">
        <button type="submit" disabled={change.isPending} className={`${pillButton} disabled:opacity-60`}>
          {change.isPending ? 'Saving…' : 'Save'}
        </button>
        <span role="status" className="text-[12px] font-semibold text-brand-green">
          {change.isSuccess && 'Saved'}
        </span>
      </div>
    </form>
  );
}

function SignOut() {
  const here = useAccountChange(() => apiSend('POST', '/auth/logout'));
  const everywhere = useAccountChange(() => apiSend('POST', '/auth/logout-all'));
  const isBusy = here.isPending || everywhere.isPending;
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={isBusy} onClick={() => here.mutate()} className={quietButton}>
          Sign out
        </button>
        <button type="button" disabled={isBusy} onClick={() => everywhere.mutate()} className={quietButton}>
          Sign out on all devices
        </button>
      </div>
      <FormError error={here.error ?? everywhere.error} />
    </div>
  );
}

export function ProfilePage() {
  return (
    <SignedIn title="Profile" icon="person" reason="You can browse everything without an account.">
      {(user) => (
        <div className="flex max-w-lg flex-col gap-3">
          <Avatar user={user} />
          <DetailsForm user={user} />
          <SignOut />
        </div>
      )}
    </SignedIn>
  );
}
