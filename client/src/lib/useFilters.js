import { useSearchParams } from 'react-router-dom';

/** A list page's filters, kept in the address. Returns the chosen ones and a way to replace them. */
export function useFilters(names) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries([...params].filter(([name, value]) => names.includes(name) && value));
  return [values, (next) => setParams(next)];
}
