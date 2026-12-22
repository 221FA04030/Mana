import { MODULES } from '../../config/modules.js';
import { useAuthOptions } from './useAuth.js';

/** The categories to show: all but those an administrator has switched off. */
export function useModules() {
  const off = useAuthOptions()?.switchedOff ?? [];
  return MODULES.filter(({ key }) => !off.includes(key));
}
