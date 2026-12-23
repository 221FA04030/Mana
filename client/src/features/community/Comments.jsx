import { useRef } from 'react';
import { Author } from '../../components/Author.jsx';
import { Button } from '../../components/Button.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { EmptyNote } from '../../components/EmptyNote.jsx';
import { FormError, inputClass } from '../../components/Field.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { apiSend } from '../../lib/api.js';
import { timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { useAction, useGuard, useMe } from '../auth/useAuth.js';

export function Comments({ postId }) {
  const path = `/posts/${postId}/comments`;
  const comments = usePages(['comments', postId], path);
  const form = useRef(null);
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
        <input
          name="text"
          maxLength={500}
          aria-label="Write a comment"
          placeholder="Write a comment"
          className={inputClass}
        />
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
            <div className="flex items-center justify-between gap-2">
              <Author person={comment.author} note={timeAgo(comment.createdAt)} />
              {comment.canDelete && (
                <ConfirmButton
                  label="Delete"
                  question="Delete this comment?"
                  disabled={remove.isPending}
                  onConfirm={() => remove.mutate(comment.id)}
                  variant="text"
                  size="sm"
                />
              )}
            </div>
            <p className="pl-11.5 text-body leading-snug break-words">{comment.text}</p>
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
