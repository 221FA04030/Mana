import { createContext, useContext, useMemo, useState } from 'react';
import { ALL_TENALI, LOCALITIES } from '../config/localities.js';

const KEY = 'mana.locality';
const LocalityContext = createContext(null);

function readSaved() {
  try {
    const saved = localStorage.getItem(KEY);
    return LOCALITIES.includes(saved) ? saved : ALL_TENALI;
  } catch {
    return ALL_TENALI; // storage blocked (private browsing)
  }
}

export function LocalityProvider({ children }) {
  const [locality, setLocality] = useState(readSaved);
  const value = useMemo(
    () => ({
      locality,
      choose(next) {
        setLocality(next);
        try {
          localStorage.setItem(KEY, next);
        } catch {
          // Storage blocked: the choice still holds until the page is closed.
        }
      },
    }),
    [locality],
  );
  return <LocalityContext value={value}>{children}</LocalityContext>;
}

export const useLocality = () => useContext(LocalityContext);
