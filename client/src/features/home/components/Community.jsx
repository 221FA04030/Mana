import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { joinParts, timeAgo } from '../../../lib/format.js';
import { Empty, Loading, Section } from './Section.jsx';

const MOST = 5;
const count = (n, one, many) => n > 0 && `${n} ${n === 1 ? one : many}`;

const Byline = ({ post }) => (
  <p className="text-[13px] text-ink-muted">
    <span className="font-semibold text-ink">{post.author.name}</span>
    {' · '}
    {joinParts(
      post.locality,
      timeAgo(post.createdAt),
      count(post.likeCount, 'like', 'likes'),
      count(post.commentCount, 'comment', 'comments'),
    )}
  </p>
);

/** The link covers its article, so the whole post can be pressed. */
const PostTitle = ({ post, className }) => (
  <h3>
    <Link to={`/posts/${post.id}`} className="after:absolute after:inset-0 hover:underline">
      <span className={`break-words ${className}`}>{post.text}</span>
    </Link>
  </h3>
);

/** The newest post is set large; the next few follow as short lines. */
export function Community({ posts }) {
  const [first, ...rest] = posts?.slice(0, MOST) ?? [];
  return (
    <Section
      id="sec-community"
      title="Latest from Tenali"
      note="From people in the community"
      more={{ to: '/community', label: 'All posts' }}
    >
      {!posts && <Loading className="h-72" />}
      {posts?.length === 0 && (
        <Empty to="/community/new" action="Write the first post">
          No posts yet.
        </Empty>
      )}
      {first && (
        <div className="grid items-start gap-6 md:grid-cols-2 md:gap-12">
          <article className="relative flex flex-col gap-3 rounded-xl bg-mint-top p-5 md:p-7">
            {first.imageUrl && (
              <Photo src={first.imageUrl} icon="forum_fill" className="aspect-16/9 w-full rounded-lg" />
            )}
            <PostTitle
              post={first}
              className="line-clamp-5 font-display text-[22px] leading-snug font-semibold md:text-[27px]"
            />
            <Byline post={first} />
          </article>
          <ul className="border-b border-border">
            {rest.map((post) => (
              <li key={post.id} className="border-t border-border">
                <article className="relative flex items-start gap-3 py-3.5">
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <PostTitle post={post} className="line-clamp-2 text-[15px] leading-snug font-semibold" />
                    <Byline post={post} />
                  </div>
                  {post.imageUrl && (
                    <Photo src={post.imageUrl} icon="forum_fill" className="h-16 w-20 rounded-lg" />
                  )}
                </article>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Section>
  );
}
