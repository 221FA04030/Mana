import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { Badge } from '../../components/Badge.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { cardClass } from '../../components/surfaces.js';
import { ShareButton } from '../../components/ShareButton.jsx';
import { TOPICS } from '../../config/topics.js';
import { joinParts, timeAgo } from '../../lib/format.js';
import { LikeButton } from './LikeButton.jsx';
import { t } from '../../i18n/t.js';
import { localityName } from '../../config/localities.js';

/** Drawn again only when its post changes, so "Show more" leaves the posts already there alone. `isFeed` is for Community: the words come before the photo, and the place has a line of its own. */
export const FeedPost = memo(function FeedPost({ post, isFeed = false }) {
  const to = `/posts/${post.id}`;
  return (
    <article className={`flex h-full flex-col overflow-hidden ${cardClass}`}>
      <div className="flex items-start justify-between gap-2 p-3">
        <Author
          isPoster
          person={post.author}
          note={
            isFeed
              ? joinParts(timeAgo(post.createdAt), post.isEdited && t('common.edited'))
              : joinParts(
                  localityName(post.locality),
                  timeAgo(post.createdAt),
                  post.isEdited && t('common.edited'),
                )
          }
        />
        {TOPICS[post.topic] && (
          <span className="shrink-0">
            <Badge tone="green">{TOPICS[post.topic]}</Badge>
          </span>
        )}
      </div>
      <Link to={to} className="flex flex-1 flex-col gap-3 -outline-offset-2">
        {post.imageUrl && (
          <span className={`relative ${isFeed ? 'order-1 mx-3 overflow-hidden rounded-control' : ''}`}>
            <Photo src={post.imageUrl} alt="" icon="forum_fill" tile="blue" className="h-56 w-full" />
            {post.photoCount > 1 && (
              <span className="absolute right-2 bottom-2">
                <Badge tone="dark">{t('community.photocountPhotos', { photoCount: post.photoCount })}</Badge>
              </span>
            )}
          </span>
        )}
        <span className="line-clamp-6 px-3 text-reading leading-snug break-words whitespace-pre-line">
          {post.text}
        </span>
      </Link>
      {isFeed && post.locality && (
        <p className="flex items-center gap-1 px-3 pt-2.5 text-small text-ink-muted">
          <Icon name="location_on" size={16} className="text-brand-green" />
          {localityName(post.locality)}
        </p>
      )}
      <div className="mx-3 mt-2 flex items-center gap-5 border-t border-border py-1 text-small font-semibold text-ink-muted">
        <LikeButton post={post} />
        <Link to={to} className="inline-flex min-h-9 items-center gap-1 tabular-nums">
          <Icon name="chat_bubble" size={18} />
          {post.commentCount}
          <span className="sr-only"> {t('common.comments')}</span>
        </Link>
        <span className="ml-auto">
          <ShareButton
            title={t('community.nameOnManaTenali', { name: post.author.name })}
            path={to}
            look={{ variant: 'text', size: 'sm' }}
          />
        </span>
      </div>
    </article>
  );
});
