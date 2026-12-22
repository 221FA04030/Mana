import { useSearchParams } from 'react-router-dom';

/** `values` with one of them changed, or taken out when `value` is empty. */
export const withFilter = (values, name, value) =>
  Object.fromEntries(Object.entries({ ...values, [name]: value }).filter(([, kept]) => kept));

/** A list page's filters, kept in the address. Returns the chosen ones and a way to replace them. */
export function useFilters(names) {
  const [params, setParams] = useSearchParams();
  const values = Object.fromEntries([...params].filter(([name, value]) => names.includes(name) && value));
  return [values, (next) => setParams(next)];
}
