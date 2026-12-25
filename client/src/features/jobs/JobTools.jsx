import { Button } from '../../components/Button.jsx';
import { FormError } from '../../components/Field.jsx';
import { Icon } from '../../components/Icon.jsx';
import { toolsClass } from '../../components/surfaces.js';
import { counted, t } from '../../i18n/t.js';
import { useJobState } from './useJob.js';

/** What an owner does with a posted job beside editing it: read who applied, close it, mark it as filled. */
export function JobActions({ job, onDone, size }) {
  const setState = useJobState(job.id);
  const step = (state, label) => (
    <Button
      variant="quiet"
      size={size}
      disabled={setState.isPending}
      onClick={() => setState.mutate(state, { onSuccess: onDone })}
    >
      {label}
    </Button>
  );
  return (
    <>
      <Button to={`/jobs/${job.id}/applications`} variant="soft" size={size}>
        <Icon name="group" size={18} />
        {counted(job.applicationCount ?? 0, 'application', 'applications')}
      </Button>
      {job.isOpen && step('filled', t('jobs.markAsFilled'))}
      {job.isOpen && step('closed', t('jobs.closeJob'))}
      {job.closedAs && step('open', t('jobs.openAgain'))}
      <FormError error={setState.error} />
    </>
  );
}

export const JobTools = ({ job }) => (
  <section aria-label={t('jobs.manageJob')} className={toolsClass}>
    <p className="text-body font-bold">{t('jobs.manageJob')}</p>
    <div className="flex flex-wrap items-center gap-2">
      <JobActions job={job} />
    </div>
  </section>
);
