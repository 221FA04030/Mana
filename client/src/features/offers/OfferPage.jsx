import { Link, useParams } from 'react-router-dom';
import { DetailState } from '../../components/DetailState.jsx';
import { Facts } from '../../components/Facts.jsx';
import { Photo } from '../../components/Photo.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { ShareButton } from '../../components/ShareButton.jsx';
import { pillButton } from '../../components/StateCard.jsx';
import { MODULES } from '../../config/modules.js';
import { formatDay } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { BannerCard } from '../home/components/PromoBanners.jsx';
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
  const module = MODULES.find(({ key }) => key === offer.module);
  const open = offer.targetName
    ? { to: targetPath(offer), label: `See ${offer.targetName}` }
    : !offer.target && module && { to: module.path, label: `See ${module.label}` };
  const rows = [
    ['Code', offer.code],
    ['First day', formatDay(offer.startsAt)],
    ['Last day', formatDay(offer.endsAt)],
  ];
  return (
    <article className="flex flex-col gap-4">
      {photo && (
        <Photo
          src={photo.url}
          alt=""
          icon="campaign"
          tile="amber"
          className="aspect-2/1 w-full rounded-2xl"
        />
      )}
      <div>
        {offer.sponsored && (
          <span className="rounded-full border border-border px-2 py-0.5 text-[10px] font-extrabold uppercase">
            Sponsored
          </span>
        )}
        <h1 className="mt-1.5 text-[20px] leading-tight font-extrabold break-words">{offer.title}</h1>
        <p className="mt-1 text-[14px] break-words">{offer.subtitle}</p>
      </div>
      <ReviewTools item={offer} kind={KINDS.promotion} warning={whyNotShown(offer)} />
      {offer.placement === 'banner' && offer.review && (
        <div>
          <p className="mb-1.5 text-[13px] font-bold">How the banner looks on Home</p>
          <div inert className="overflow-hidden">
            <BannerCard banner={offer} />
          </div>
        </div>
      )}
      {open && (
        <Link to={open.to} className={`${pillButton} flex h-11 items-center justify-center`}>
          <span className="truncate">{open.label}</span>
        </Link>
      )}
      <Facts rows={rows} />
      <div className="flex flex-wrap items-center gap-2">
        <ShareButton title={offer.title} path={`/offers/${offer.id}`} />
        {!offer.isMine && <ReportButton targetType="promotion" targetId={offer.id} />}
      </div>
    </article>
  );
}

export function OfferPage() {
  const { id } = useParams();
  const offer = useReviewed(KINDS.promotion, id);
  usePageTitle(offer.data?.title ?? 'Offer');
  return (
    <div className="mx-auto max-w-xl px-4">
      <DetailState
        query={offer}
        icon="campaign"
        missing="This offer is no longer here"
        back={{ to: '/offers', label: 'See all offers' }}
      >
        {(data) => <Offer key={data.id} offer={data} />}
      </DetailState>
    </div>
  );
}
