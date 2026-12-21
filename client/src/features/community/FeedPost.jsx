import { Link } from 'react-router-dom';
import { Author } from '../../components/Author.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Photo } from '../../components/Photo.jsx';
import { joinParts, timeAgo } from '../../lib/format.js';
import { LikeButton } from './LikeButton.jsx';

export function FeedPost({ post }) {
  const to = `/posts/${post.id}`;
  return (
    <article className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-xs">
      <div className="p-3">
        <Author person={post.author} note={joinParts(post.locality, timeAgo(post.createdAt))} />
      </div>
      <Link to={to} className="flex flex-1 flex-col gap-3 -outline-offset-2">
        {post.imageUrl && (
          <span className="relative">
            <Photo src={post.imageUrl} alt="" icon="forum_fill" tile="blue" className="h-56 w-full" />
            {post.photoCount > 1 && (
              <span className="absolute right-2 bottom-2 rounded-full bg-ink/75 px-2 py-0.5 text-[11px] font-bold text-surface">
                {post.photoCount} photos
              </span>
            )}
          </span>
        )}
        <span className="line-clamp-6 px-3 text-[14px] leading-snug break-words whitespace-pre-line">
          {post.text}
        </span>
      </Link>
      <div className="mx-3 mt-2 flex items-center gap-5 border-t border-border py-1 text-[12px] font-semibold text-ink-muted">
        <LikeButton post={post} />
        <Link to={to} className="inline-flex min-h-9 items-center gap-1 tabular-nums">
          <Icon name="chat_bubble" size={18} />
          {post.commentCount}
          <span className="sr-only"> comments</span>
        </Link>
      </div>
    </article>
  );
}
