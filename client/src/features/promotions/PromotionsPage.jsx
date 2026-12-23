import { EmptyNote } from '../../components/EmptyNote.jsx';
import { Button, TextLink } from '../../components/Button.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Page } from '../../components/Page.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Skeleton } from '../../components/Skeleton.jsx';
import { LoadError } from '../../components/StateCard.jsx';
import { CARD_GRID, WIDE_GRID } from '../../components/surfaces.js';
import { PROMOTION_KINDS } from '../../config/modules.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { EventListCard } from '../events/EventListCard.jsx';
import { useSavedIds } from '../listings/useSavedIds.js';
import { PromotionCard } from '../offers/PromotionCard.jsx';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { PromotionTabs } from './PromotionTabs.jsx';

const FEW = 3;
const LISTS = {
  events: { api: '/events', key: ['events'], Card: EventListCard, empty: 'No events coming up yet.' },
  offers: { api: '/promotions', key: ['promotions'], Card: PromotionCard, empty: 'No offers right now.' },
  ads: {
    api: '/promotions',
    key: ['promotions'],
    query: { placement: 'banner' },
    Card: PromotionCard,
    empty: 'No advertisements right now.',
  },
};

function Part({ kind: { key, label, path }, savedIds }) {
  const { api, key: queryKey, query, Card, empty } = LISTS[key];
  const list = usePages(queryKey, api, query);
  let content;
  if (list.isPending) content = <Skeleton className="h-card-offer" />;
  else if (list.isError)
    content = <LoadError title={`${label} didn't load`} error={list.error} onRetry={list.refetch} />;
  else if (!list.items.length) content = <EmptyNote>{empty}</EmptyNote>;
  else
    content = (
      <ul className={key === 'events' ? CARD_GRID : WIDE_GRID}>
        {list.items.slice(0, FEW).map((item) => (
          <li key={item.id} className="min-w-0">
            <Card item={item} savedIds={savedIds} />
          </li>
        ))}
      </ul>
    );
  return (
    <section aria-label={label} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <SectionHeading>{label}</SectionHeading>
        <span className="shrink-0 text-body">
          <TextLink to={path} aria-label={`See all ${label.toLowerCase()}`}>
            See All
          </TextLink>
        </span>
      </div>
      {content}
    </section>
  );
}

/** Events, offers and advertisements in one place. */
export function PromotionsPage() {
  usePageTitle('Events & Promotions');
  const savedIds = useSavedIds();
  return (
    <Page>
      <LeafyTop />
      <FeatureHead
        photo="municipality"
        title="Events & Promotions"
        about="What is on, and what shops are offering"
      />
      <Button to="/promotions/new" size="lg" className="shadow-card sm:self-start">
        <Icon name="add" size={20} />
        Create Promotion
      </Button>
      <PromotionTabs />
      {PROMOTION_KINDS.map((kind) => (
        <Part key={kind.key} kind={kind} savedIds={savedIds} />
      ))}
    </Page>
  );
}
