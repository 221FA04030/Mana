import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FormError, inputClass } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';

function PostForm({ user }) {
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState([]);
  const [isUploading, setUploading] = useState(false);
  const create = useAction((body) => apiSend('POST', '/posts', body), { refresh: [['posts'], ['home']] });
  const textError = create.error?.fields?.text;

  function onSubmit(event) {
    event.preventDefault();
    const { text, locality } = Object.fromEntries(new FormData(event.currentTarget));
    create.mutate(
      { text, locality: locality || undefined, photoIds: photos.map((photo) => photo.id) },
      { onSuccess: ({ data }) => navigate(`/posts/${data.id}`, { replace: true }) },
    );
  }

  return (
    <form noValidate onSubmit={onSubmit} className="flex max-w-lg flex-col gap-3">
      <label className="flex flex-col gap-1 text-[13px] font-bold">
        What&apos;s happening?
        <textarea
          name="text"
          rows={5}
          maxLength={1000}
          aria-invalid={Boolean(textError)}
          aria-describedby={textError ? 'post-text-error' : undefined}
          className={`${inputClass} h-auto py-2.5 font-normal`}
        />
      </label>
      {textError && (
        <p id="post-text-error" className="text-[12px] font-semibold text-coral-red">
          {textError}
        </p>
      )}
      {options?.uploads && (
        <PhotoPicker purpose="post" max={4} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
      <LocalitySelect defaultValue={user.locality} emptyLabel="Don't say" />
      <FormError error={create.error} />
      <button
        type="submit"
        disabled={create.isPending || isUploading}
        className={`${pillButton} h-11 disabled:opacity-60`}
      >
        {create.isPending ? 'Posting…' : 'Post'}
      </button>
    </form>
  );
}

export function NewPostPage() {
  return (
    <SignedIn title="Create post" icon="forum" reason="Sign in to post in the community.">
      {(user) => <PostForm user={user} />}
    </SignedIn>
  );
}
