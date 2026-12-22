import { useState } from 'react';
import { Button } from '../../../components/Button.jsx';
import { Field } from '../../../components/Field.jsx';
import { useAdmin } from '../useAdmin.jsx';

/** Finds members by name or email. `onPick` gets { id, name }. */
export function PersonPicker({ label, hint, onPick }) {
  const [words, setWords] = useState('');
  const q = words.trim();
  const found = useAdmin('/users', { q, status: 'active' }, { enabled: q.length > 1 });
  return (
    <div className="flex flex-col gap-2">
      <Field
        label={label}
        type="search"
        autoComplete="off"
        placeholder="Name or email"
        hint={hint}
        value={words}
        onChange={(event) => setWords(event.target.value)}
        // Enter here looks for a person; it must not send the form around it.
        onKeyDown={(event) => event.key === 'Enter' && event.preventDefault()}
      />
      {q.length > 1 && found.data && (
        <ul className="flex flex-col divide-y divide-border rounded-control border border-border">
          {found.data.data.slice(0, 5).map(({ id, name, email }) => (
            <li key={id} className="flex items-center justify-between gap-2 px-3 py-2">
              <span className="min-w-0">
                <span className="block truncate text-body font-bold">{name}</span>
                <span className="block truncate text-small text-ink-muted">{email}</span>
              </span>
              <Button
                size="sm"
                variant="soft"
                aria-label={`Choose ${name}`}
                onClick={() => {
                  onPick({ id, name });
                  setWords('');
                }}
              >
                Choose
              </Button>
            </li>
          ))}
          {!found.data.data.length && <li className="px-3 py-2 text-small text-ink-muted">Nobody found.</li>}
        </ul>
      )}
    </div>
  );
}
