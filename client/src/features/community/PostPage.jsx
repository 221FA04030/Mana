import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { Badge } from '../../components/Badge.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { EditButton } from '../../components/EditButton.jsx';
import { FormError } from '../../components/Field.jsx';
import { Description, Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { cardClass } from '../../components/surfaces.js';
import { TOPICS } from '../../config/topics.js';
import { apiGet } from '../../lib/api.js';
import { joinParts, timeAgo } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { ModerationTools } from '../moderation/ModerationTools.jsx';
import { useDelete } from '../submissions/useDelete.js';
import { Comments } from './Comments.jsx';
import { LikeButton } from './LikeButton.jsx';
import { PostShared } from './PostShared.jsx';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

function Post({ post }) {
  const navigate = useNavigate();
  const remove = useDelete('post', post.id);
  return (
    <>
      <article className={`flex flex-col gap-3 p-4 ${cardClass}`}>
        <div className="flex items-start justify-between gap-2">
          <Author
            isPoster
            person={post.author}
            note={joinParts(
              localityName(post.locality),
              timeAgo(post.createdAt),
              post.isEdited && t('common.edited'),
            )}
          />
          {TOPICS[post.topic] && <Badge tone="green">{TOPICS[post.topic]}</Badge>}
        </div>
        <Description>{post.text}</Description>
        {post.photos.map(({ id, url }, i) => (
          <img
            key={id}
            src={url}
            alt={t('community.photoIFromName', { i: i + 1, name: post.author.name })}
            loading="lazy"
            className="w-full rounded-card"
          />
        ))}
        <div className="flex flex-wrap items-center gap-3 border-y border-border py-2 text-body font-semibold text-ink-muted">
          {!post.isHidden && <LikeButton post={post} />}
          <ShareButton
            title={t('community.nameOnManaTenali', { name: post.author.name })}
            path={`/posts/${post.id}`}
          />
          {post.canEdit && !post.isHidden && <EditButton to={`/posts/${post.id}/edit`} />}
          {post.canDelete ? (
            <DeleteButton
              what={t('community.thisPost')}
              isBusy={remove.isPending}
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
  usePageTitle(post.data ? t('common.postByName', { name: post.data.author.name }) : t('common.post'));
  return (
    <Page width="reading">
      <PageTop title={t('common.post')} />
      <PostShared postId={id} />
      <DetailState
        query={post}
        icon="forum"
        missing={t('community.thisPostIsNoLonger')}
        back={{ to: '/community', label: t('common.goToCommunity') }}
      >
        {(data) => <Post post={data} />}
      </DetailState>
    </Page>
  );
}
