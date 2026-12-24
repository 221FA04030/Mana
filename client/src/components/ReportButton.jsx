import { useState } from 'react';
import { useAction, useGuard } from '../features/auth/useAuth.js';
import { apiSend } from '../lib/api.js';
import { Button } from './Button.jsx';
import { Field, FormError, Select } from './Field.jsx';
import { t, words } from '../i18n/t.js';

export const REASONS = words({
  spam: 'common.spamOrRepeated',
  scam: 'common.looksLikeAScam',
  offensive: 'common.offensiveOrHarmful',
  wrong: 'common.wrongOrOutOfDate',
  other: 'common.somethingElse',
});

/** `look` is for the closed button: a comment has room only for a small one. */
export function ReportButton({ kind, targetId, look = { variant: 'quiet' } }) {
  const [open, setOpen] = useState(false);
  const guard = useGuard();
  const report = useAction((body) => apiSend('POST', '/reports', body), {
    done: ['success', t('common.reportSentSuccessfully'), t('common.ourTeamWillLookAt')],
  });

  if (report.isSuccess) {
    return (
      <p role="status" className="text-small font-semibold text-brand-green-dark">
        {t('common.thanksWellTakeALook')}
      </p>
    );
  }
  if (!open) {
    return (
      <Button onClick={() => guard(() => setOpen(true))} {...look}>
        {t('common.report')}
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
      <Select label={t('common.whatsWrong')} name="reason" options={REASONS} />
      <Field label={t('common.detailsOptional')} name="note" maxLength={500} />
      <FormError error={report.error} />
      <span className="flex gap-2">
        <Button type="submit" disabled={report.isPending}>
          {t('common.sendReport')}
        </Button>
        <Button onClick={() => setOpen(false)} variant="quiet">
          {t('common.cancel')}
        </Button>
      </span>
    </form>
  );
}
