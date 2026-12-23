import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { FormError, Select, TextArea } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { cardClass } from '../../components/surfaces.js';
import { TOPICS } from '../../config/topics.js';
import { apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';

const LONGEST = 500;

function PostForm({ user }) {
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState([]);
  const [length, setLength] = useState(0);
  const [isUploading, setUploading] = useState(false);
  const create = useAction((body) => apiSend('POST', '/posts', body), {
    refresh: [['posts'], ['home']],
    done: 'Post created successfully!',
  });
  const textError = create.error?.fields?.text;

  function onSubmit(event) {
    event.preventDefault();
    const { text, locality, topic } = Object.fromEntries(new FormData(event.currentTarget));
    create.mutate(
      {
        text,
        locality: locality || undefined,
        topic: topic || undefined,
        photoIds: photos.map((photo) => photo.id),
      },
      { onSuccess: ({ data }) => navigate(`/posts/${data.id}`, { replace: true }) },
    );
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className={`flex w-full max-w-form flex-col gap-4 p-4 sm:p-5 ${cardClass}`}
    >
      <TextArea
        label="What's happening?"
        name="text"
        rows={5}
        maxLength={LONGEST}
        icon="edit"
        placeholder="Ask a question or share something with your neighbours…"
        count={length}
        onChange={(event) => setLength(event.target.value.length)}
        error={textError}
      />
      <Select
        label="What is it about? (optional)"
        name="topic"
        icon="category"
        options={{ '': 'Nothing in particular', ...TOPICS }}
        defaultValue=""
      />
      {options?.uploads && (
        <PhotoPicker
          purpose="post"
          max={4}
          photos={photos}
          onChange={setPhotos}
          onBusy={setUploading}
          hasSlots
        />
      )}
      <LocalitySelect defaultValue={user.locality} emptyLabel="Don't say" icon="location_on" />
      <FormError error={create.error} />
      <Button type="submit" isBusy={create.isPending} disabled={isUploading} size="lg" className="w-full">
        {!create.isPending && <Icon name="send" size={18} />}
        {create.isPending ? 'Posting…' : 'Post'}
      </Button>
    </form>
  );
}

export function NewPostPage() {
  return (
    <SignedIn title="Create Post" icon="forum" reason="Sign in to post in the community.">
      {(user) => (
        <>
          <p className="-mt-2 text-body text-ink-muted">
            Share news, questions and ideas with people in Tenali.
          </p>
          <PostForm user={user} />
        </>
      )}
    </SignedIn>
  );
}
