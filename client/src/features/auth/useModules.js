import { MODULES } from '../../config/modules.js';
import { useAuthOptions } from './useAuth.js';

/** Rentals is two of the API's modules: it goes only when both are off. */
const PARTS = { rentals: ['bikes', 'cars'] };

/** The API's names of the features an administrator has switched off. */
export const useSwitchedOff = () => useAuthOptions()?.switchedOff ?? [];

/** The categories to show: all but those an administrator has switched off. */
export function useModules() {
  const off = useSwitchedOff();
  return MODULES.filter(({ key }) => !(PARTS[key] ?? [key]).every((part) => off.includes(part)));
}
