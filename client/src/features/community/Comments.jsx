import { useRef } from 'react';
import { Author } from '../../components/Author.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { FormError, inputClass } from '../../components/Field.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { useAction, useGuard } from '../auth/useAuth.js';

export function Comments({ postId }) {
  const path = `/posts/${postId}/comments`;
  const comments = usePages(['comments', postId], path);
  const form = useRef(null);
  const guard = useGuard();
  const refresh = [['comments', postId], ['post', postId], ['posts'], ['home']];
  const add = useAction((text) => apiSend('POST', path, { text }), { refresh });
  const remove = useAction((id) => apiSend('DELETE', `${path}/${id}`), { refresh });

  function onSubmit(event) {
    event.preventDefault();
    const text = new FormData(event.currentTarget).get('text').trim();
    if (text) guard(() => add.mutate(text, { onSuccess: () => form.current?.reset() }));
  }

  return (
    <section aria-labelledby="comments-title" className="flex flex-col gap-3">
      <h2 id="comments-title" className="text-[15px] font-extrabold">
        Comments
      </h2>
      <form ref={form} onSubmit={onSubmit} className="flex gap-2">
        <input
          name="text"
          maxLength={500}
          aria-label="Write a comment"
          placeholder="Write a comment"
          className={inputClass}
        />
        <button
          type="submit"
          disabled={add.isPending}
          className={`${pillButton} shrink-0 disabled:opacity-60`}
        >
          Send
        </button>
      </form>
      <FormError error={add.error && { message: add.error.message }} />
      <FormError error={remove.error} />
      <PagedList
        pages={comments}
        className="flex flex-col divide-y divide-border"
        errorTitle="Comments didn't load"
        empty={<p className="text-[13px] text-ink-muted">No comments yet.</p>}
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
                  className="px-2 py-1.5 text-[12px] font-bold text-ink-muted"
                />
              )}
            </div>
            <p className="pl-[46px] text-[13px] leading-snug break-words">{comment.text}</p>
          </div>
        )}
      </PagedList>
    </section>
  );
}
