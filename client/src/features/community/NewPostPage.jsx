import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { Form, FormError, Select, TextArea } from '../../components/Field.jsx';
import { LocalitySelect } from '../../components/LocalitySelect.jsx';
import { PhotoPicker } from '../../components/PhotoPicker.jsx';
import { TOPICS } from '../../config/topics.js';
import { apiSend } from '../../lib/api.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction, useAuthOptions } from '../auth/useAuth.js';

function PostForm({ user }) {
  const navigate = useNavigate();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState([]);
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
    <Form onSubmit={onSubmit}>
      <TextArea label="What's happening?" name="text" rows={5} maxLength={1000} error={textError} />
      <Select
        label="What is it about? (optional)"
        name="topic"
        options={{ '': 'Nothing in particular', ...TOPICS }}
        defaultValue=""
      />
      {options?.uploads && (
        <PhotoPicker purpose="post" max={4} photos={photos} onChange={setPhotos} onBusy={setUploading} />
      )}
      <LocalitySelect defaultValue={user.locality} emptyLabel="Don't say" />
      <FormError error={create.error} />
      <Button type="submit" disabled={create.isPending || isUploading} size="lg">
        {create.isPending ? 'Posting…' : 'Post'}
      </Button>
    </Form>
  );
}

export function NewPostPage() {
  return (
    <SignedIn title="Create post" icon="forum" reason="Sign in to post in the community.">
      {(user) => <PostForm user={user} />}
    </SignedIn>
  );
}
