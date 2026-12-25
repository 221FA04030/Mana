import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { Dialog } from '../../components/Dialog.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { apiSend } from '../../lib/api.js';
import { formatEventTime, joinParts, timeAgo } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { useAction } from '../auth/useAuth.js';
import { goneTitle, labelOf, NEWS_ICONS, pageOf, PRIORITIES, PRIORITY_TONES } from './words.js';
import { t } from '../../i18n/t.js';

const refresh = [['notifications']];
const roundButton =
  'relative inline-flex h-10 w-10 items-center justify-center rounded-full text-ink-muted hover:bg-surface-soft disabled:opacity-60';
/** Important and urgent messages stand out from events and offers, read or not. */
const EDGES = { important: 'border-l-4 border-l-warning', urgent: 'border-l-4 border-l-coral-red' };

function News({ item }) {
  const { id, type, title, message, startsAt, priority, canOpen, at, isNew } = item;
  const read = useAction(() => apiSend('POST', `/notifications/${id}/read`), { refresh, isQuiet: true });
  const remove = useAction(() => apiSend('DELETE', `/notifications/${id}`), {
    refresh,
    done: t('notifications.deleted'),
  });
  const name = title ?? goneTitle();
  const about = joinParts(startsAt && formatEventTime(startsAt), message);
  return (
    <article
      className={`relative flex items-start gap-3 rounded-card border border-border py-3 pr-1.5 pl-3 shadow-card transition-colors ${canOpen ? 'hover:border-border-strong' : ''} ${isNew ? 'bg-tile-green' : 'bg-surface'} ${EDGES[priority] ?? ''}`}
    >
      <Icon name={NEWS_ICONS[type]} size={22} className="mt-0.5 text-brand-green" />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <p className="flex flex-wrap items-center gap-1.5 text-small font-semibold text-ink-muted">
          {labelOf(item)}
          {PRIORITY_TONES[priority] && <Badge tone={PRIORITY_TONES[priority]}>{PRIORITIES[priority]}</Badge>}
        </p>
        <p className={`text-reading break-words ${isNew ? 'font-bold' : 'font-semibold'}`}>
          {isNew && <span className="sr-only">{t('notifications.new')} </span>}
          {canOpen ? (
            <Link
              to={pageOf(item)}
              onClick={() => isNew && read.mutate()}
              className="before:absolute before:inset-0 before:rounded-card"
            >
              {name}
            </Link>
          ) : (
            name
          )}
        </p>
        {about && <p className="line-clamp-2 text-body break-words">{about}</p>}
        <p className="text-small text-ink-muted">{timeAgo(at)}</p>
      </div>
      {/* Above the link that covers the card. */}
      <div className="flex shrink-0">
        {isNew && (
          <button
            type="button"
            title={t('notifications.markAsRead')}
            aria-label={t('notifications.markTitleAsRead', { title: name })}
            disabled={read.isPending}
            onClick={() => read.mutate()}
            className={roundButton}
          >
            <Icon name="check" size={20} />
          </button>
        )}
        <button
          type="button"
          title={t('common.delete')}
          aria-label={t('notifications.deleteTitle', { title: name })}
          disabled={remove.isPending}
          onClick={() => remove.mutate()}
          className={roundButton}
        >
          <Icon name="delete" size={18} />
        </button>
      </div>
    </article>
  );
}

function ClearDialog({ until, onClose }) {
  const clear = useAction(() => apiSend('POST', '/notifications/clear', { until }), {
    refresh,
    done: t('notifications.cleared'),
  });
  return (
    <Dialog title={t('notifications.clearHistoryQuestion')} onClose={onClose}>
      <p className="text-body">{t('notifications.clearHistoryAbout')}</p>
      <div className="flex justify-end gap-2">
        <Button variant="quiet" size="lg" onClick={onClose}>
          {t('common.cancel')}
        </Button>
        <Button
          variant="danger"
          size="lg"
          isBusy={clear.isPending}
          onClick={() => clear.mutate(undefined, { onSuccess: onClose })}
        >
          {t('notifications.yesClear')}
        </Button>
      </div>
    </Dialog>
  );
}

/** The person's own notifications, and what can be done with all of them. */
export function NotificationList() {
  const news = usePages(['notifications', 'list'], '/notifications', {}, { staleTime: 0 });
  const [isClearing, setClearing] = useState(false);
  const until = news.items[0]?.at; // what comes in meanwhile is left alone
  const readAll = useAction(() => apiSend('POST', '/notifications/read', { until }), {
    refresh,
    done: t('notifications.allRead'),
  });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-2">
        {until && (
          <>
            {news.items.some(({ isNew }) => isNew) && (
              <Button variant="soft" isBusy={readAll.isPending} onClick={() => readAll.mutate()}>
                {t('notifications.markAllAsRead')}
              </Button>
            )}
            <Button variant="quiet" aria-haspopup="dialog" onClick={() => setClearing(true)}>
              {t('notifications.clearHistory')}
            </Button>
          </>
        )}
        <Button to="/profile/permissions" variant="quiet">
          <Icon name="settings" size={18} />
          {t('notifications.preferences')}
        </Button>
      </div>
      <PagedList
        pages={news}
        className="flex flex-col gap-2"
        errorTitle={t('notifications.notificationsDidntLoad')}
        empty={
          <StateCard icon="notifications" title={t('notifications.nothingNewYet')}>
            {t('notifications.whatShowsUpHere')}
          </StateCard>
        }
      >
        {(item) => <News item={item} />}
      </PagedList>
      {isClearing && <ClearDialog until={until} onClose={() => setClearing(false)} />}
    </div>
  );
}

export const NotificationsPage = () => (
  <SignedIn
    title={t('navigation.notifications')}
    icon="notifications"
    reason={t('notifications.whatShowsUpHere')}
  >
    {() => <NotificationList />}
  </SignedIn>
);
