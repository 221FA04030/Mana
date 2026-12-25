import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { CONTENT } from '../../config/content.js';
import { apiSend } from '../../lib/api.js';
import { timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { SUBMITTED, trackPath } from '../submissions/submission.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction } from '../auth/useAuth.js';
import { t, words } from '../../i18n/t.js';

const OUTCOMES = words({
  approved: 'notifications.wasApprovedAndIsLive',
  rejected: 'notifications.needsChangesBeforeItCan',
  hidden: 'notifications.wasHiddenByAnAdmin',
  restored: 'notifications.isVisibleAgain',
});
const ICONS = {
  like: 'favorite_fill',
  comment: 'chat_bubble',
  application: 'work',
  decision: 'check',
  announcement: 'campaign',
};

function sentence({ type, targetName, kind, actor, others, outcome }) {
  if (type === 'announcement') return targetName;
  const { noun } = CONTENT[kind];
  if (type === 'decision') return t('notifications.yourNounOutcome', { noun, outcome: OUTCOMES[outcome] });
  let who = actor?.name ?? t('notifications.someone');
  if (others)
    who = t(others === 1 ? 'notifications.andOneOther' : 'notifications.andOthers', { who, others });
  if (type === 'application') return t('notifications.whoAppliedForYourJob', { who });
  return t(type === 'like' ? 'notifications.whoLikedYourNoun' : 'notifications.whoCommentedOnYourNoun', {
    who,
    noun,
  });
}

function News({ item }) {
  const { type, kind, targetId, targetName, canOpen, note, at, isNew } = item;
  const box = `flex items-start gap-3 rounded-card border border-border p-3 shadow-card transition-colors ${canOpen ? 'hover:border-border-strong' : ''} ${isNew ? 'bg-tile-green' : 'bg-surface'}`;
  const content = (
    <>
      <Icon name={ICONS[type]} size={20} className="mt-0.5 shrink-0 text-brand-green" />
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="text-reading font-bold break-words">
          {isNew && <span className="sr-only">{t('notifications.new')} </span>}
          {sentence(item)}
        </span>
        {type !== 'announcement' && <span className="truncate text-body">{targetName}</span>}
        {note && (
          <span className="text-body break-words">
            {type !== 'announcement' && t('notifications.reason') + ' '}
            {note}
          </span>
        )}
        <span className="text-small text-ink-muted">{timeAgo(at)}</span>
      </span>
    </>
  );
  // An admin's decision opens the whole story: the reason, and what to do next.
  const isDecision = type === 'decision' && Object.hasOwn(SUBMITTED, kind);
  let to = canOpen && kind && `${CONTENT[kind].page}/${targetId}`;
  if (isDecision) to = trackPath(kind, targetId);
  if (type === 'application') to += '/applications';
  return canOpen ? (
    <Link to={to} className={box}>
      {content}
    </Link>
  ) : (
    <div className={box}>{content}</div>
  );
}

/** The person's own notifications, marked read once they are seen. */
export function NotificationList() {
  const news = usePages(['notifications', 'list'], '/notifications', {}, { staleTime: 0 });
  const { mutate: markRead } = useAction((until) => apiSend('POST', '/notifications/read', { until }), {
    refresh: [['notifications', 'unread']], // not the list: what is new stays marked while it is read
    isQuiet: true,
  });
  const newest = news.items[0];
  const until = newest?.isNew && !news.isFetching ? newest.at : null;
  useEffect(() => {
    if (until) markRead(until);
  }, [until, markRead]);
  return (
    <PagedList
      pages={news}
      className="flex flex-col gap-2"
      errorTitle={t('notifications.notificationsDidntLoad')}
      empty={
        <StateCard icon="notifications" title={t('notifications.nothingNewYet')}>
          {t('notifications.likesCommentsAndDecisionsAbout')}
        </StateCard>
      }
    >
      {(item) => <News item={item} />}
    </PagedList>
  );
}

export const NotificationsPage = () => (
  <SignedIn
    title={t('navigation.notifications')}
    icon="notifications"
    reason={t('notifications.signInToSeeLikes')}
  >
    {() => <NotificationList />}
  </SignedIn>
);
