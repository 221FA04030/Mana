import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { FactGrid, Highlights, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { EVENT_CATEGORIES, EVENTS } from '../../config/events.js';
import { formatEventSpan, formatPhone, formatPrice } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventListCard } from './EventListCard.jsx';
import { DateBlock } from '../home/components/cards.jsx';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { t } from '../../i18n/t.js';

const entry = (price) => (price === 0 ? t('common.free') : price && formatPrice(price));

const canSave = (event) => !event.isMine && isLive(event);

function Event({ event }) {
  const hasEnded = new Date(event.endsAt) <= new Date();
  const facts = [
    { icon: 'confirmation_number', label: t('common.entry'), value: entry(event.price) },
    { icon: 'group', label: t('events.organizer'), value: event.organizer },
    { icon: 'call', label: t('common.phone'), value: event.phone && formatPhone(event.phone) },
  ];
  return (
    <DetailLayout media={<Gallery photos={event.photos} name={event.name} type={EVENTS} hasDots />}>
      {hasEnded && <Notice>{t('events.thisEventHasEnded')}</Notice>}
      <ReviewTools item={event} kind={KINDS.event} warning={hasEnded && t('events.itHasEndedSoIt')} />
      <div className="flex items-center gap-3">
        <DateBlock iso={event.startsAt} />
        <p className="min-w-0 text-title leading-snug font-extrabold">
          {formatEventSpan(event.startsAt, event.endsAt)}
        </p>
      </div>
      <Highlights
        facts={[
          {
            icon: EVENTS.icons[event.category] ?? EVENTS.icon,
            label: t('common.kind'),
            value: EVENT_CATEGORIES[event.category],
          },
          ...facts.slice(0, 2),
        ]}
      />
      <MapCard where={[event.venue, event.locality]} />
      {event.description && (
        <Part title={t('events.aboutThisEvent')}>
          <Description>{event.description}</Description>
        </Part>
      )}
      {facts.some(({ value }) => value) && (
        <Part title={t('common.details')}>
          <FactGrid facts={facts} />
        </Part>
      )}
      {event.registrationUrl && !hasEnded && (
        <div>
          <Button
            href={event.registrationUrl}
            target="_blank"
            rel="noreferrer nofollow"
            size="lg"
            className="w-full"
          >
            {t('events.register')}
          </Button>
          <p className="mt-1 text-center text-small text-ink-muted">
            {t('common.opensHostname', { hostname: new URL(event.registrationUrl).hostname })}
          </p>
        </div>
      )}
      <ContactLinks
        phone={!hasEnded && event.phone}
        where={[event.venue, event.locality]}
        isMain={!event.registrationUrl}
      />
      {canSave(event) && (
        <div className="flex">
          <ReportButton kind="event" targetId={event.id} />
        </div>
      )}
    </DetailLayout>
  );
}

export function EventPage() {
  const { id } = useParams();
  const event = useReviewed(KINDS.event, id);
  usePageTitle(event.data?.name ?? t('common.event2'));
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={event.isPending ? '' : (event.data?.name ?? t('common.event2'))}
        actions={
          event.data && (
            <ItemActions
              kind={canSave(event.data) ? 'event' : undefined}
              item={event.data}
              path={`/events/${id}`}
            />
          )
        }
      />
      <DetailState
        query={event}
        icon="celebration"
        missing={t('events.thisEventIsNoLonger')}
        back={{ to: '/events', label: t('events.seeAllEvents') }}
      >
        {(data) => (
          <>
            <Event key={data.id} event={data} />
            <PickRail
              title={t('events.moreEvents')}
              icon="celebration"
              queryKey={['events']}
              path="/events"
              query={{}}
              keep={(item) => item.id !== data.id}
            >
              {(item) => <EventListCard item={item} isWide={false} />}
            </PickRail>
          </>
        )}
      </DetailState>
    </Page>
  );
}
