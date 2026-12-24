import { useRef, useState } from 'react';
import { Author } from '../../components/Author.jsx';
import { Button } from '../../components/Button.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { FormError, inputClass } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { apiSend } from '../../lib/api.js';
import { joinParts, timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { useAction, useGuard, useMe } from '../auth/useAuth.js';
import { t } from '../../i18n/t.js';

const TEXT = { name: 'text', maxLength: 500, className: inputClass };

/** Changes one's own comment where it stands. */
function CommentForm({ path, comment, refresh, onDone }) {
  const save = useAction((text) => apiSend('PUT', `${path}/${comment.id}`, { text }), {
    refresh,
    done: t('community.commentUpdatedSuccessfully'),
  });
  function onSubmit(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('text').trim();
    if (!text) event.currentTarget.elements.text.focus();
    else save.mutate(text, { onSuccess: onDone });
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 pl-11.5">
      <input {...TEXT} autoFocus aria-label={t('community.yourComment')} defaultValue={comment.text} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" isBusy={save.isPending}>
          {t('common.saveChanges')}
        </Button>
        <Button variant="quiet" size="sm" disabled={save.isPending} onClick={onDone}>
          {t('common.cancel')}
        </Button>
      </div>
      <FormError error={save.error && { message: save.error.message }} />
    </form>
  );
}

export function Comments({ postId }) {
  const path = `/posts/${postId}/comments`;
  const comments = usePages(['comments', postId], path);
  const form = useRef(null);
  const [editing, setEditing] = useState(null); // the comment's id
  const guard = useGuard();
  const { user } = useMe();
  const refresh = [['comments', postId], ['post', postId], ['posts'], ['home']];
  const add = useAction((text) => apiSend('POST', path, { text }), {
    refresh,
    done: t('community.commentAddedSuccessfully'),
  });
  const remove = useAction((id) => apiSend('DELETE', `${path}/${id}`), {
    refresh,
    done: t('common.commentDeletedSuccessfully'),
  });

  function onSubmit(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('text').trim();
    if (!text) event.currentTarget.elements.text.focus();
    else guard(() => add.mutate(text, { onSuccess: () => form.current?.reset() }));
  }

  return (
    <section aria-labelledby="comments-title" className="flex flex-col gap-3">
      <SectionHeading id="comments-title">{t('common.comments2')}</SectionHeading>
      <form ref={form} onSubmit={onSubmit} className="flex gap-2">
        <input
          {...TEXT}
          aria-label={t('community.writeAComment')}
          placeholder={t('community.writeAComment')}
        />
        <Button type="submit" disabled={add.isPending} size="lg" className="shrink-0">
          {t('common.send')}
        </Button>
      </form>
      <FormError error={add.error && { message: add.error.message }} />
      <FormError error={remove.error} />
      <PagedList
        pages={comments}
        className="flex flex-col divide-y divide-border"
        errorTitle={t('community.commentsDidntLoad')}
        empty={<EmptyNote>{t('community.noCommentsYet')}</EmptyNote>}
      >
        {(comment) => (
          <div className="flex flex-col gap-1.5 py-3">
            <Author
              person={comment.author}
              note={joinParts(timeAgo(comment.createdAt), comment.isEdited && t('common.edited'))}
            />
            {editing === comment.id ? (
              <CommentForm
                path={path}
                comment={comment}
                refresh={[['comments', postId]]}
                onDone={() => setEditing(null)}
              />
            ) : (
              <>
                <p className="pl-11.5 text-body leading-snug break-words">{comment.text}</p>
                {comment.canDelete && (
                  <div className="flex pl-8.5">
                    {comment.canEdit && (
                      <EditButton onClick={() => setEditing(comment.id)} variant="text" size="sm" />
                    )}
                    <DeleteButton
                      what={t('community.thisComment')}
                      isBusy={remove.isPending && remove.variables === comment.id}
                      disabled={remove.isPending}
                      onConfirm={() => remove.mutate(comment.id)}
                      variant="text"
                      size="sm"
                    />
                  </div>
                )}
              </>
            )}
            {comment.author.id !== user?.id && (
              <div className="pl-8.5">
                <ReportButton kind="comment" targetId={comment.id} look={{ variant: 'text', size: 'sm' }} />
              </div>
            )}
          </div>
        )}
      </PagedList>
    </section>
  );
}
