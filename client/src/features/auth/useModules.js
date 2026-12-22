import { MODULES } from '../../config/modules.js';
import { useAuthOptions } from './useAuth.js';

/** Rentals is two of the API's modules: it goes only when both are off. */
const PARTS = { rentals: ['bikes', 'cars'] };

/** Whether a category is shown: false once an administrator has switched it, or all its parts, off. */
export function useIsShown() {
  const off = useAuthOptions()?.switchedOff ?? [];
  return (key) => !(PARTS[key] ?? [key]).every((part) => off.includes(part));
}

/** The categories to show. */
export function useModules() {
  const isShown = useIsShown();
  return MODULES.filter(({ key }) => isShown(key));
}
