import { useState } from 'react';
import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { Button } from './Button.jsx';
import { Field, FormError, Select } from './Field.jsx';

export const REASONS = {
  spam: 'Spam or repeated',
  scam: 'Looks like a scam',
  offensive: 'Offensive or harmful',
  wrong: 'Wrong or out of date',
  other: 'Something else',
};

/** `look` is for the closed button: a comment has room only for a small one. */
export function ReportButton({ kind, targetId, look = { variant: 'quiet' } }) {
  const [open, setOpen] = useState(false);
  const guard = useGuard();
  const report = useAction((body) => apiSend('POST', '/reports', body), {
    done: ['success', 'Report sent successfully!', 'Our team will look at it.'],
  });

  if (report.isSuccess) {
    return (
      <p role="status" className="text-small font-semibold text-brand-green-dark">
        Thanks. We&apos;ll take a look.
      </p>
    );
  }
  if (!open) {
    return (
      <Button onClick={() => guard(() => setOpen(true))} {...look}>
        Report
      </Button>
    );
  }
  function onSubmit(event) {
    event.preventDefault();
    const { reason, note } = Object.fromEntries(new FormData(event.currentTarget));
    report.mutate({ kind, targetId, reason, note: note.trim() || undefined });
  }
  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-2 rounded-card border border-border p-3">
      <Select label="What's wrong?" name="reason" options={REASONS} />
      <Field label="Details (optional)" name="note" maxLength={500} />
      <FormError error={report.error} />
      <span className="flex gap-2">
        <Button type="submit" disabled={report.isPending}>
          Send report
        </Button>
        <Button onClick={() => setOpen(false)} variant="quiet">
          Cancel
        </Button>
      </span>
    </form>
  );
}
