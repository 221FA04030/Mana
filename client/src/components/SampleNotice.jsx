import { useAuthOptions } from '../features/auth/useAuth.js';
import { Notice } from './Notice.jsx';

/** Says that a test site's content is made up. */
export function SampleNotice() {
  if (!useAuthOptions()?.sample) return null;
  return (
    <Notice tone="warning">
      Local test site with sample data. These people, places and prices are not real, and nothing here is
      kept.
    </Notice>
  );
}
