import { useParams } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Description, Page } from '../../components/Page.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { SummaryCard } from '../../components/SummaryCard.jsx';
import { moduleOf } from '../../config/modules.js';
import { formatDay, joinParts } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { OfferPrice } from '../home/components/cards.jsx';
import { BannerCard } from './BannerCard.jsx';
import { StepCard } from '../listings/StepParts.jsx';
import { KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { targetPath } from './targets.js';

/** Approved is not enough to be on show: the place or event must be too, and the first day must come. */
function whyNotShown({ target, targetName, startsAt, endsAt }) {
  if (new Date(endsAt) <= new Date()) return 'It has ended, so it is no longer shown.';
  if (target && !targetName) return 'It is not shown now, because the place or event it is for is not live.';
  if (new Date(startsAt) > new Date()) return `Approved. It will show from ${formatDay(startsAt)}.`;
  return null;
}

function Offer({ offer }) {
  const [photo] = offer.photos;
  const isAd = offer.placement === 'banner';
  const hasEnded = new Date(offer.endsAt) <= new Date();
  const module = moduleOf(offer.module);
  const lines = offer.link || offer.phone || offer.address || offer.locality;
  const open = offer.targetName
    ? { to: targetPath(offer), label: `See ${offer.targetName}` }
    : !offer.target && !lines && module && { to: module.path, label: `See ${module.label}` };
  const facts = [
    { icon: 'storefront', label: 'From', value: offer.businessName ?? offer.targetName },
    { icon: 'confirmation_number', label: 'Code', value: offer.code },
    { icon: 'location_on', label: 'Address', value: joinParts(offer.address, offer.locality) },
    { icon: 'call', label: 'Phone', value: offer.phone },
    { icon: 'today', label: isAd ? 'First day' : 'Valid from', value: formatDay(offer.startsAt) },
    { icon: 'event', label: 'Last day', value: formatDay(offer.endsAt) },
  ];
  return (
    <article className="flex flex-col gap-4">
      {photo && (
        <Photo
          src={photo.url}
          alt=""
          icon="campaign"
          tile="amber"
          className="aspect-2/1 w-full rounded-card"
        />
      )}
      <ReviewTools item={offer} kind={KINDS.promotion} warning={whyNotShown(offer)} />
      {offer.placement === 'banner' && offer.review && (
        <div>
          <p className="mb-1.5 text-body font-bold">How its card looks</p>
          <div inert className="overflow-hidden">
            <BannerCard banner={offer} />
          </div>
        </div>
      )}
      <SummaryCard
        lead={
          <div>
            <span className="flex flex-wrap gap-1.5">
              <Badge tone={isAd ? 'blue' : 'green'} caps>
                {isAd ? 'Ad' : 'Offer'}
              </Badge>
              {offer.sponsored && <Badge caps>Sponsored</Badge>}
            </span>
            <p className="mt-2 text-reading font-semibold break-words">{offer.subtitle}</p>
            <OfferPrice item={offer} />
          </div>
        }
        facts={facts}
      >
        {offer.link && !hasEnded && (
          <div>
            <Button
              href={offer.link}
              target="_blank"
              rel="noreferrer nofollow sponsored"
              size="lg"
              className="w-full"
            >
              {offer.ctaText ?? 'Learn more'}
            </Button>
            <p className="mt-1 text-center text-small text-ink-muted">Opens {new URL(offer.link).hostname}</p>
          </div>
        )}
        {!hasEnded && (offer.phone || offer.address) && (
          <ContactLinks phone={offer.phone} where={[offer.address, offer.locality]} isMain={!offer.link} />
        )}
        {open && (
          <Button
            to={open.to}
            variant={!hasEnded && (offer.link || offer.phone) ? 'quiet' : 'primary'}
            size="lg"
            className="w-full"
          >
            <span className="truncate">{open.label}</span>
          </Button>
        )}
      </SummaryCard>
      {offer.description && (
        <StepCard icon="description" title="About">
          <Description>{offer.description}</Description>
        </StepCard>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <ShareButton title={offer.title} path={`/offers/${offer.id}`} />
        {!offer.isMine && <ReportButton kind="promotion" targetId={offer.id} />}
      </div>
    </article>
  );
}

export function OfferPage() {
  const { id } = useParams();
  const offer = useReviewed(KINDS.promotion, id);
  usePageTitle(offer.data?.title ?? 'Offer');
  return (
    <Page width="reading">
      <FeatureHead title={offer.isPending ? '' : (offer.data?.title ?? 'Offer')} />
      <DetailState
        query={offer}
        icon="campaign"
        missing="This offer is no longer here"
        back={{ to: '/promotions', label: 'See Events & Promotions' }}
      >
        {(data) => <Offer key={data.id} offer={data} />}
      </DetailState>
    </Page>
  );
}
