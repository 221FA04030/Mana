import { useAuthOptions } from '../features/auth/useAuth.js';

/** Says on every page that a test site's content is made up. */
export function SampleNotice() {
  if (!useAuthOptions()?.sample) return null;
  return (
    <p role="note" className="wrap">
      <span className="block rounded-lg bg-tile-amber px-3 py-2 text-[13px] font-medium text-gold-ink">
        Local test site with sample data. These people, places and prices are not real, and nothing here is
        kept.
      </span>
    </p>
  );
}
