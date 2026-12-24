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

const TEXT = { name: 'text', maxLength: 500, className: inputClass };

/** Changes one's own comment where it stands. */
function CommentForm({ path, comment, refresh, onDone }) {
  const save = useAction((text) => apiSend('PUT', `${path}/${comment.id}`, { text }), {
    refresh,
    done: 'Comment updated successfully!',
  });
  function onSubmit(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('text').trim();
    if (!text) event.currentTarget.elements.text.focus();
    else save.mutate(text, { onSuccess: onDone });
  }
  return (
    <form onSubmit={onSubmit} className="flex flex-col gap-2 pl-11.5">
      <input {...TEXT} autoFocus aria-label="Your comment" defaultValue={comment.text} />
      <div className="flex gap-2">
        <Button type="submit" size="sm" isBusy={save.isPending}>
          Save changes
        </Button>
        <Button variant="quiet" size="sm" disabled={save.isPending} onClick={onDone}>
          Cancel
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
    done: 'Comment added successfully!',
  });
  const remove = useAction((id) => apiSend('DELETE', `${path}/${id}`), {
    refresh,
    done: 'Comment deleted successfully!',
  });

  function onSubmit(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('text').trim();
    if (!text) event.currentTarget.elements.text.focus();
    else guard(() => add.mutate(text, { onSuccess: () => form.current?.reset() }));
  }

  return (
    <section aria-labelledby="comments-title" className="flex flex-col gap-3">
      <SectionHeading id="comments-title">Comments</SectionHeading>
      <form ref={form} onSubmit={onSubmit} className="flex gap-2">
        <input {...TEXT} aria-label="Write a comment" placeholder="Write a comment" />
        <Button type="submit" disabled={add.isPending} size="lg" className="shrink-0">
          Send
        </Button>
      </form>
      <FormError error={add.error && { message: add.error.message }} />
      <FormError error={remove.error} />
      <PagedList
        pages={comments}
        className="flex flex-col divide-y divide-border"
        errorTitle="Comments didn't load"
        empty={<EmptyNote>No comments yet.</EmptyNote>}
      >
        {(comment) => (
          <div className="flex flex-col gap-1.5 py-3">
            <Author
              person={comment.author}
              note={joinParts(timeAgo(comment.createdAt), comment.isEdited && 'Edited')}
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
                      what="this comment"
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
