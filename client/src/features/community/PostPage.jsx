import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { ConfirmButton } from '../../components/ConfirmButton.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FormError } from '../../components/Field.jsx';
import { Description, Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { cardClass } from '../../components/surfaces.js';
import { TOPICS } from '../../config/topics.js';
import { apiGet, apiSend } from '../../lib/api.js';
import { joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useAction } from '../auth/useAuth.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { Comments } from './Comments.jsx';
import { useJustShared } from './justShared.js';
import { LikeButton } from './LikeButton.jsx';
import { PostShared } from './PostShared.jsx';

function Post({ post }) {
  const { shared, clear } = useJustShared();
  const navigate = useNavigate();
  const remove = useAction(() => apiSend('DELETE', `/posts/${post.id}`), {
    refresh: [['posts'], ['home']],
    done: 'Post deleted successfully!',
  });
  return (
    <>
      <article className={`flex flex-col gap-3 p-4 ${cardClass}`}>
        <div className="flex items-start justify-between gap-2">
          <Author
            person={post.author}
            note={joinParts(post.locality, timeAgo(post.createdAt), post.isEdited && 'Edited')}
          />
          {TOPICS[post.topic] && <Badge tone="green">{TOPICS[post.topic]}</Badge>}
        </div>
        <Description>{post.text}</Description>
        {post.photos.map(({ id, url }, i) => (
          <img
            key={id}
            src={url}
            alt={`Photo ${i + 1} from ${post.author.name}`}
            loading="lazy"
            className="w-full rounded-card"
          />
        ))}
        <div className="flex flex-wrap items-center gap-3 border-y border-border py-2 text-body font-semibold text-ink-muted">
          {!post.isHidden && <LikeButton post={post} />}
          <ShareButton title={`${post.author.name} on Mana Tenali`} path={`/posts/${post.id}`} />
          {post.canEdit && !post.isHidden && (
            <Button to={`/posts/${post.id}/edit`} variant="quiet">
              Edit
            </Button>
          )}
          {post.canDelete ? (
            <ConfirmButton
              label="Delete"
              question="Delete this post?"
              disabled={remove.isPending}
              onConfirm={() =>
                remove.mutate(undefined, {
                  onSuccess: () => {
                    if (shared?.id === post.id) clear();
                    navigate('/community', { replace: true });
                  },
                })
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
    <Page width="reading">
      <PageTop title="Post" />
      <PostShared postId={id} />
      <DetailState
        query={post}
        icon="forum"
        missing="This post is no longer here"
        back={{ to: '/community', label: 'Go to Community' }}
      >
        {(data) => <Post post={data} />}
      </DetailState>
    </Page>
  );
}
