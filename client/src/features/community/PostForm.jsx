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
import { useAction, useAuthOptions } from '../auth/useAuth.js';
import { useJustShared } from './justShared.js';
import { t } from '../../i18n/t.js';

const LONGEST = 500;
const LONGEST_SAVED = 1000; // what the API takes: the box on Community allows it, so an edit must too

/** Writes a post, or edits the given one. */
export function PostForm({ user, post }) {
  const navigate = useNavigate();
  const { share } = useJustShared();
  const options = useAuthOptions();
  const [photos, setPhotos] = useState(post?.photos ?? []);
  const [length, setLength] = useState(post?.text.length ?? 0);
  const [hasText, setHasText] = useState(Boolean(post));
  const [isUploading, setUploading] = useState(false);
  const save = useAction(
    (body) => (post ? apiSend('PUT', `/posts/${post.id}`, body) : apiSend('POST', '/posts', body)),
    {
      refresh: [['posts'], ['home'], ['search'], ...(post ? [['post', post.id]] : [])],
      done: post && t('community.postUpdatedSuccessfully'),
    },
  );
  const words = post
    ? { send: t('common.saveChanges'), busy: t('common.saving'), done: t('common.saved') }
    : { send: t('common.post'), busy: t('community.posting'), done: t('community.posted') };
  const textError = save.error?.fields?.text;

  function onSubmit(event) {
    event.preventDefault();
    const { text, locality, topic } = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate(
      {
        text,
        locality: locality || undefined,
        topic: topic || undefined,
        photoIds: photos.map((photo) => photo.id),
      },
      {
        onSuccess: ({ data }) => {
          if (!post) share(data);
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
        label={t('community.whatsHappening')}
        name="text"
        rows={6}
        maxLength={post ? LONGEST_SAVED : LONGEST}
        defaultValue={post?.text}
        icon="edit"
        placeholder={t('community.shareSomethingWithTheCommunity')}
        count={length}
        onChange={({ target }) => {
          setLength(target.value.length);
          setHasText(Boolean(target.value.trim()));
        }}
        error={textError}
      />
      <Select
        label={t('community.whatIsItAboutOptional')}
        name="topic"
        icon="sell"
        options={{ '': t('common.nothingInParticular'), ...TOPICS }}
        defaultValue={post?.topic ?? ''}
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
        defaultValue={post ? post.locality : user.locality}
        emptyLabel={t('community.dontSay')}
        icon="location_on"
        mark="location_on"
      />
      <FormError error={save.error} />
      <Button
        type="submit"
        isBusy={save.isPending}
        disabled={!hasText || isUploading || save.isSuccess}
        size="lg"
        className="w-full"
      >
        {!save.isPending && <Icon name={save.isSuccess ? 'check' : 'send'} size={18} />}
        {save.isPending ? words.busy : save.isSuccess ? words.done : words.send}
      </Button>
    </form>
  );
}
