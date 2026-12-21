import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FormError } from '../../components/Field.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { apiGet, apiSend } from '../../lib/api.js';
import { joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useAction } from '../auth/useAuth.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { Comments } from './Comments.jsx';
import { LikeButton } from './LikeButton.jsx';

function Post({ post }) {
  const navigate = useNavigate();
  const remove = useAction(() => apiSend('DELETE', `/posts/${post.id}`), { refresh: [['posts'], ['home']] });
  return (
    <>
      <article className="flex flex-col gap-3">
        <Author person={post.author} note={joinParts(post.locality, timeAgo(post.createdAt))} />
        <p className="text-[15px] leading-relaxed break-words whitespace-pre-line">{post.text}</p>
        {post.photos.map(({ id, url }, i) => (
          <img
            key={id}
            src={url}
            alt={`Photo ${i + 1} from ${post.author.name}`}
            loading="lazy"
            className="w-full rounded-2xl"
          />
        ))}
        <div className="flex flex-wrap items-center gap-3 border-y border-border py-2 text-[13px] font-semibold text-ink-muted">
          {!post.isHidden && <LikeButton post={post} />}
          <ShareButton title={`${post.author.name} on Mana Tenali`} path={`/posts/${post.id}`} />
          {post.canDelete ? (
            <ConfirmButton
              label="Delete"
              question="Delete this post?"
              disabled={remove.isPending}
              onConfirm={() =>
                remove.mutate(undefined, { onSuccess: () => navigate('/community', { replace: true }) })
              }
            />
          ) : (
            <ReportButton kind="post" targetId={post.id} />
          )}
        </div>
        <FormError error={remove.error} />
        <ModerationTools kind="post" item={post} isHidden={post.isHidden} />
      </article>
      {!post.isHidden && <Comments postId={post.id} />}
    </>
  );
}

export function PostPage() {
  const { id } = useParams();
  const post = useQuery({
    queryKey: ['post', id],
    queryFn: async ({ signal }) => (await apiGet(`/posts/${id}`, { signal })).data,
    staleTime: 0, // likes and comments move quickly
  });
  usePageTitle(post.data ? `Post by ${post.data.author.name}` : 'Post');
  return (
    <div className="mx-auto flex max-w-xl flex-col gap-4 px-4">
      <h1 className="sr-only">Post</h1>
      <DetailState
        query={post}
        icon="forum"
        missing="This post is no longer here"
        back={{ to: '/community', label: 'Go to Community' }}
      >
        {(data) => <Post post={data} />}
      </DetailState>
    </div>
  );
}
