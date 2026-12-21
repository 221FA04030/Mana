import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { MODULES } from '../../../config/modules.js';
import { targetPath } from '../../offers/targets.js';
import { Rail } from './Section.jsx';

const TONES = { mint: 'bg-tile-green', blue: 'bg-tile-blue', coral: 'bg-tile-red', amber: 'bg-tile-amber' };

/** A promoted place or event. Its label ("Sponsored") always shows. */
export function BannerCard({ banner }) {
  const module = MODULES.find((m) => m.key === banner.module) ?? MODULES[0];
  return (
    <Link
      to={targetPath(banner) ?? module.path}
      className={`flex h-full min-h-32 overflow-hidden rounded-xl -outline-offset-2 ${TONES[banner.tone] ?? TONES.mint}`}
    >
      <span className="flex min-w-0 flex-1 flex-col p-4">
        <span className="text-[12px] font-semibold text-ink-muted">{banner.tag}</span>
        <span className="mt-1 line-clamp-2 font-display text-[20px] leading-tight font-bold">
          {banner.title}
        </span>
        <span className="mt-auto truncate pt-2 text-[13px] text-ink-muted">{banner.subtitle}</span>
      </span>
      {banner.imageUrl && <Photo src={banner.imageUrl} icon={module.icon} className="w-32 self-stretch" />}
    </Link>
  );
}

export function Promotions({ banners = [] }) {
  if (!banners.length) return null;
  return (
    <section aria-label="Promotions" className="wrap">
      <Rail>
        {banners.map((banner) => (
          <li key={banner.id} className="w-[17.5rem] shrink-0 snap-start sm:w-[21rem]">
            <BannerCard banner={banner} />
          </li>
        ))}
      </Rail>
    </section>
  );
}
