import { useState } from 'react';
import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { FormError, inputClass } from './Field.jsx';
import { quietButton } from './PagedList.jsx';
import { pillButton } from './StateCard.jsx';

const REASONS = {
  spam: 'Spam or repeated',
  scam: 'Looks like a scam',
  offensive: 'Offensive or harmful',
  wrong: 'Wrong or out of date',
  other: 'Something else',
};

export function ReportButton({ targetType, targetId }) {
  const [open, setOpen] = useState(false);
  const guard = useGuard();
  const report = useAction((body) => apiSend('POST', '/reports', body));

  if (report.isSuccess) {
    return (
      <p role="status" className="text-[12px] font-semibold text-brand-green">
        Thanks. We&apos;ll take a look.
      </p>
    );
  }
  if (!open) {
    return (
      <button type="button" onClick={() => guard(() => setOpen(true))} className={quietButton}>
        Report
      </button>
    );
  }
  function onSubmit(event) {
    event.preventDefault();
    const { reason, note } = Object.fromEntries(new FormData(event.currentTarget));
    report.mutate({ targetType, targetId, reason, note: note.trim() || undefined });
  }
  return (
    <form onSubmit={onSubmit} className="flex w-full flex-col gap-2 rounded-2xl border border-border p-3">
      <label className="flex flex-col gap-1 text-[13px] font-bold">
        What&apos;s wrong?
        <select name="reason" className={`${inputClass} font-normal`}>
          {Object.entries(REASONS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <label className="flex flex-col gap-1 text-[13px] font-bold">
        Details (optional)
        <input name="note" maxLength={500} className={`${inputClass} font-normal`} />
      </label>
      <FormError error={report.error} />
      <span className="flex gap-2">
        <button type="submit" disabled={report.isPending} className={`${pillButton} disabled:opacity-60`}>
          Send report
        </button>
        <button type="button" onClick={() => setOpen(false)} className={quietButton}>
          Cancel
        </button>
      </span>
    </form>
  );
}
