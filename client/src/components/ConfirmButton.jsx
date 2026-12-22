import { useState } from 'react';
import { Button } from './Button.jsx';

/** A button for something that cannot be undone: the first press asks, the second does it. */
export function ConfirmButton({ label, question, onConfirm, disabled, variant = 'quiet', size }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant={variant} size={size} disabled={disabled} onClick={() => setAsking(true)}>
        {label}
      </Button>
    );
  }
  return (
    <span
      role="group"
      aria-label={question}
      className="inline-flex flex-wrap items-center gap-2 text-body font-semibold"
    >
      {question}
      <Button
        autoFocus
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        variant="danger"
        size="sm"
      >
        Yes, {label.toLowerCase()}
      </Button>
      <Button variant="text" size="sm" onClick={() => setAsking(false)}>
        Cancel
      </Button>
    </span>
  );
}
