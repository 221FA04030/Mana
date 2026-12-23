import { useEffect } from 'react';

/** After a form is refused, goes to the first field with a problem, which may be far up the page. */
export function useFocusProblem(form, error) {
  useEffect(() => {
    if (error) form.current?.querySelector('[aria-invalid="true"]')?.focus();
  }, [form, error]);
}
