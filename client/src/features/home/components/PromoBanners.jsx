import { Link } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Photo } from '../../../components/Photo.jsx';
import { MODULES, moduleOf } from '../../../config/modules.js';
import { targetPath } from '../../offers/targets.js';
import { Rail, Section } from './Section.jsx';

const TONES = {
  mint: {
    card: 'from-mint-hero to-mint-top',
    tag: 'solid',
    title: 'text-brand-green-deep',
    text: 'text-brand-green-dark',
  },
  blue: {
    card: 'from-tile-blue to-surface',
    tag: 'plain',
    title: 'text-ink',
    text: 'text-ink-muted',
  },
  coral: {
    card: 'from-coral-flash to-surface',
    tag: 'plain',
    title: 'text-ink',
    text: 'text-ink-muted',
  },
  amber: {
    card: 'from-tile-amber to-surface',
    tag: 'gold',
    title: 'text-ink',
    text: 'text-ink-muted',
  },
};

export function BannerCard({ banner }) {
  const tone = TONES[banner.tone] ?? TONES.blue;
  const module = moduleOf(banner.module) ?? MODULES[0];
  return (
    <Link
      to={targetPath(banner) ?? `/offers/${banner.id}`}
      className={`flex h-card-row w-banner shrink-0 items-center justify-between gap-2.5 overflow-hidden rounded-card border border-border bg-linear-to-r p-3.5 -outline-offset-2 sm:w-banner-wide ${tone.card}`}
    >
      <span className="min-w-0 flex-1">
        <Badge tone={tone.tag} caps>
          {banner.tag}
        </Badge>
        <span className={`mt-1.5 line-clamp-2 text-lead leading-tight font-extrabold ${tone.title}`}>
          {banner.title}
        </span>
        <span className={`mt-1 block truncate text-caption font-semibold ${tone.text}`}>
          {banner.subtitle}
        </span>
      </span>
      <Photo
        src={banner.imageUrl}
        icon={module.icon}
        tile={module.tile}
        className="h-20 w-24 rounded-control"
      />
    </Link>
  );
}

/** Advertisements running now that the hero does not already show. Nothing shows when there are none. */
export const PromoBanners = ({ banners }) =>
  banners.length > 0 && (
    <Section id="sec-promotions" title="Featured in Tenali">
      <Rail items={banners}>
        {(banner) => (
          <li key={banner.id} className="shrink-0">
            <BannerCard banner={banner} />
          </li>
        )}
      </Rail>
    </Section>
  );
