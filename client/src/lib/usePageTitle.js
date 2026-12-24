import { useEffect } from 'react';
import { t } from '../i18n/t.js';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Mana Tenali` : t('common.manaTenaliEverythingLocalIn');
  }, [title]);
}
