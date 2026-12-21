import { useEffect } from 'react';

export function usePageTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · Mana Tenali` : 'Mana Tenali: everything local in Tenali';
  }, [title]);
}
