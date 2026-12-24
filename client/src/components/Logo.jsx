import { Link } from 'react-router-dom';
import { t } from '../i18n/t.js';

const LETTER = { fill: 'none', strokeWidth: 10.5, strokeLinejoin: 'round', strokeLinecap: 'round' };

/** The round MT mark: a white M, a lime T growing two leaves. */
export const MtLogo = ({ className = '' }) => (
  <svg viewBox="0 0 120 120" aria-hidden="true" className={className}>
    <defs>
      <linearGradient id="mt-ring" x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="var(--color-leaf-lime)" />
        <stop offset="1" stopColor="var(--color-leaf)" />
      </linearGradient>
      <radialGradient id="mt-disc" cx=".4" cy=".3" r=".8">
        <stop stopColor="var(--color-leaf-deep)" />
        <stop offset="1" stopColor="var(--color-leaf-night)" />
      </radialGradient>
    </defs>
    <circle cx="60" cy="60" r="60" fill="url(#mt-ring)" />
    <circle cx="60" cy="60" r="55.5" className="fill-on-color" />
    <circle cx="60" cy="60" r="52.5" fill="url(#mt-disc)" />
    <g transform="translate(15.5 0) skewX(-13)">
      <path d="M68 47H93M80.5 47V79" {...LETTER} className="stroke-leaf-lime" />
      <path d="M29 79V47L43.5 67L58 47V79" {...LETTER} className="stroke-on-color" />
    </g>
    <g className="fill-leaf-lime">
      <path d="M83 40C72 38 68 31 69 24C78 24 84 30 83 40z" />
      <path d="M84 40C84 29 91 22 102 22C103 32 96 40 84 40z" />
    </g>
  </svg>
);

export const BrandMark = () => <MtLogo className="h-10 w-10 shrink-0" />;

const TONES = {
  green: ['text-brand-green-deep', 'text-brand-green-dark'],
  light: ['text-on-color', 'text-mint-hero'],
};

/** The brand block as the header draws it, for pages without the header. `light` is for a dark ground. */
export const Logo = ({ tone = 'green' }) => (
  <Link
    to="/"
    aria-label={t('common.manatenaliHome')}
    className="flex shrink-0 items-center gap-2 max-lg:min-h-control"
  >
    <BrandMark />
    <span className="min-w-0">
      <span className={`block text-lead leading-none font-extrabold ${TONES[tone][0]}`}>
        {t('common.manatenali')}
      </span>
      <span className={`mt-0.5 block text-caption font-semibold ${TONES[tone][1]}`}>
        {t('common.tenaliAp')}
      </span>
    </span>
  </Link>
);
