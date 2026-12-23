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
import { useJustShared } from './justShared.js';

const LONGEST = 500;

/** A photo on its way up, beside the page's first words. */
const Illustration = () => (
  <svg viewBox="0 0 120 96" aria-hidden="true" className="h-20 w-24 shrink-0">
    <ellipse cx="62" cy="86" rx="46" ry="6" className="fill-tile-green" />
    <rect
      x="34"
      y="12"
      width="70"
      height="54"
      rx="9"
      transform="rotate(7 69 39)"
      className="fill-leaf-lime"
    />
    <rect
      x="22"
      y="20"
      width="74"
      height="58"
      rx="10"
      className="fill-surface stroke-brand-green"
      strokeWidth="3"
    />
    <rect x="29" y="27" width="60" height="44" rx="5" className="fill-tile-green" />
    <circle cx="43" cy="39" r="5.5" className="fill-warning" />
    <path d="M29 66L48 49L59 59L70 45L89 63V66Q89 71 84 71H34Q29 71 29 66z" className="fill-leaf-fresh" />
    <circle cx="96" cy="72" r="15" className="fill-brand-green stroke-surface" strokeWidth="3" />
    <path
      d="M96 79V65M90 71L96 65L102 71"
      fill="none"
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="stroke-surface"
    />
    <path d="M14 34C6 32 4 26 5 20C12 20 16 26 14 34z" className="fill-leaf" />
  </svg>
);

function PostForm({ user }) {
  const navigate = useNavigate();
  const { share } = useJustShared();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState([]);
  const [length, setLength] = useState(0);
  const [hasText, setHasText] = useState(false);
  const [isUploading, setUploading] = useState(false);
  const create = useAction((body) => apiSend('POST', '/posts', body), {
    refresh: [['posts'], ['home']],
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
      {
        onSuccess: ({ data }) => {
          share(data);
          navigate(`/posts/${data.id}`, { replace: true });
        },
      },
    );
  }

  return (
    <form
      noValidate
      onSubmit={onSubmit}
      className={`flex w-full max-w-form flex-col gap-5 p-4 sm:p-5 ${cardClass}`}
    >
      <TextArea
        label="What's happening?"
        name="text"
        rows={6}
        maxLength={LONGEST}
        icon="edit"
        placeholder="Share something with the community..."
        count={length}
        onChange={({ target }) => {
          setLength(target.value.length);
          setHasText(Boolean(target.value.trim()));
        }}
        error={textError}
      />
      <Select
        label="What is it about? (optional)"
        name="topic"
        icon="sell"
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
      <LocalitySelect
        defaultValue={user.locality}
        emptyLabel="Don't say"
        icon="location_on"
        mark="location_on"
      />
      <FormError error={create.error} />
      <Button
        type="submit"
        isBusy={create.isPending}
        disabled={!hasText || isUploading || create.isSuccess}
        size="lg"
        className="w-full"
      >
        {!create.isPending && <Icon name={create.isSuccess ? 'check' : 'send'} size={18} />}
        {create.isPending ? 'Posting…' : create.isSuccess ? 'Posted' : 'Post'}
      </Button>
    </form>
  );
}

export function NewPostPage() {
  return (
    <SignedIn title="Create Post" icon="forum" reason="Sign in to post in the community.">
      {(user) => (
        <>
          <div className="-mt-2 flex items-center justify-between gap-3 sm:max-w-form">
            <p className="text-body leading-snug text-ink-muted">
              Share updates, news, events or anything with the ManaTenali community.
            </p>
            <Illustration />
          </div>
          <PostForm user={user} />
        </>
      )}
    </SignedIn>
  );
}
