import { MODULES } from '../../config/modules.js';
import { useAuthOptions } from './useAuth.js';

/** Rentals is two of the API's modules: it goes only when both are off. */
const PARTS = { rentals: ['bikes', 'cars'] };

/** The categories to show: all but those an administrator has switched off. */
export function useModules() {
  const off = useAuthOptions()?.switchedOff ?? [];
  return MODULES.filter(({ key }) => !(PARTS[key] ?? [key]).every((part) => off.includes(part)));
}
