import { useAuthOptions } from '../features/auth/useAuth.js';
import { Notice } from './Notice.jsx';
import { t } from '../i18n/t.js';

/** Says that a test site's content is made up. */
export function SampleNotice() {
  if (!useAuthOptions()?.sample) return null;
  return <Notice tone="warning">{t('common.testSiteWithSampleData')}</Notice>;
}
