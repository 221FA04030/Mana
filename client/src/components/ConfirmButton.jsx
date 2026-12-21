import { useState } from 'react';
import { quietButton } from './PagedList.jsx';

/** A button for something that cannot be undone: the first press asks, the second does it. */
export function ConfirmButton({ label, question, onConfirm, disabled, className = quietButton }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" disabled={disabled} onClick={() => setAsking(true)} className={className}>
        {label}
      </button>
    );
  }
  return (
    <span
      role="group"
      aria-label={question}
      className="inline-flex flex-wrap items-center gap-2 text-[13px] font-semibold"
    >
      {question}
      <button
        type="button"
        autoFocus
        disabled={disabled}
        onClick={() => {
          setAsking(false);
          onConfirm();
        }}
        className="rounded-full bg-coral-red px-3 py-1.5 text-[12px] font-bold text-surface disabled:opacity-60"
      >
        Yes, {label.toLowerCase()}
      </button>
      <button type="button" onClick={() => setAsking(false)} className="px-2 py-1.5 text-[12px] font-bold">
        Cancel
      </button>
    </span>
  );
}
