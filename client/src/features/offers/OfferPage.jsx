import { useParams } from 'react-router-dom';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { FactGrid, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Description, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { moduleOf } from '../../config/modules.js';
import { formatDay, formatPhone } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { OfferPrice } from '../home/components/cards.jsx';
import { BannerCard } from './BannerCard.jsx';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { targetPath } from './targets.js';
import { t } from '../../i18n/t.js';

/** Approved is not enough to be on show: the place or event must be too, and the first day must come. */
function whyNotShown({ target, targetName, startsAt, endsAt }) {
  if (new Date(endsAt) <= new Date()) return t('offers.itHasEndedSoIt');
  if (target && !targetName) return t('offers.itIsNotShownNow');
  if (new Date(startsAt) > new Date())
    return t('offers.approvedItWillShowFrom', { startsAt: formatDay(startsAt) });
  return null;
}

function Offer({ offer }) {
  const [photo] = offer.photos;
  const isAd = offer.placement === 'banner';
  const hasEnded = new Date(offer.endsAt) <= new Date();
  const module = moduleOf(offer.module);
  const lines = offer.link || offer.phone || offer.address || offer.locality;
  const open = offer.targetName
    ? { to: targetPath(offer), label: t('offers.seeTargetname', { targetName: offer.targetName }) }
    : !offer.target &&
      !lines &&
      module && { to: module.path, label: t('offers.seeLabel', { label: module.label }) };
  const facts = [
    { icon: 'storefront', label: t('common.from2'), value: offer.businessName ?? offer.targetName },
    { icon: 'confirmation_number', label: t('offers.code'), value: offer.code },
    { icon: 'call', label: t('common.phone'), value: offer.phone && formatPhone(offer.phone) },
    {
      icon: 'today',
      label: isAd ? t('common.firstDay') : t('offers.validFrom'),
      value: formatDay(offer.startsAt),
    },
    { icon: 'event', label: t('common.lastDay'), value: formatDay(offer.endsAt) },
  ];
  return (
    <article className="flex flex-col gap-4">
      {photo && (
        <Photo
          src={photo.url}
          alt=""
          icon="campaign"
          tile="amber"
          className="aspect-2/1 w-full rounded-panel"
        />
      )}
      <ReviewTools item={offer} kind={KINDS.promotion} warning={whyNotShown(offer)} />
      {offer.placement === 'banner' && offer.review && (
        <div>
          <p className="mb-1.5 text-body font-bold">{t('offers.howItsCardLooks')}</p>
          <div inert className="overflow-hidden">
            <BannerCard banner={offer} />
          </div>
        </div>
      )}
      <div>
        <span className="flex flex-wrap gap-1.5">
          <Badge tone="green" caps>
            {isAd ? t('common.ad') : t('common.offer')}
          </Badge>
          {offer.sponsored && <Badge caps>{t('common.sponsored')}</Badge>}
        </span>
        <p className="mt-2 text-title leading-snug font-extrabold break-words">{offer.subtitle}</p>
        <OfferPrice item={offer} />
      </div>
      <MapCard where={[offer.address, offer.locality]} />
      {offer.description && (
        <Part title={isAd ? t('common.about') : t('offers.aboutThisOffer')}>
          <Description>{offer.description}</Description>
        </Part>
      )}
      <Part title={t('common.details')}>
        <FactGrid facts={facts} />
      </Part>
      {offer.link && !hasEnded && (
        <div>
          <Button
            href={offer.link}
            target="_blank"
            rel="noreferrer nofollow sponsored"
            size="lg"
            className="w-full"
          >
            {offer.ctaText ?? t('offers.learnMore')}
          </Button>
          <p className="mt-1 text-center text-small text-ink-muted">
            {t('common.opensHostname', { hostname: new URL(offer.link).hostname })}
          </p>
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
      {!offer.isMine && (
        <div className="flex">
          <ReportButton kind="promotion" targetId={offer.id} />
        </div>
      )}
    </article>
  );
}

export function OfferPage() {
  const { id } = useParams();
  const offer = useReviewed(KINDS.promotion, id);
  usePageTitle(offer.data?.title ?? t('common.offer'));
  return (
    <Page width="reading">
      <LeafyTop />
      <PageTop
        title={offer.isPending ? '' : (offer.data?.title ?? t('common.offer'))}
        actions={offer.data && <ItemActions item={offer.data} path={`/offers/${id}`} />}
      />
      <DetailState
        query={offer}
        icon="campaign"
        missing={t('offers.thisOfferIsNoLonger')}
        back={{ to: '/promotions', label: t('offers.seeEventsAndPromotions') }}
      >
        {(data) => <Offer key={data.id} offer={data} />}
      </DetailState>
    </Page>
  );
}
