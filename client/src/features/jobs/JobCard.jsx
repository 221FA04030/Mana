import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { GridCard } from '../../components/GridCard.jsx';
import { localityName } from '../../config/localities.js';
import { EMPLOYMENT_TYPES, EXPERIENCE, JOB_ICONS, SALARY_PER, salaryOf } from '../../config/jobs.js';
import { formatShortDay, timeAgo } from '../../lib/format.js';
import { t } from '../../i18n/t.js';

/** A job in a list: who is hiring, what it pays, the experience it needs, and the way to apply. A sideways row has it upright. */
export function JobCard({ item, savedIds, isWide = true }) {
  const page = `/jobs/${item.id}`;
  return (
    <GridCard
      isWide={isWide}
      to={page}
      kind="job"
      item={item}
      savedIds={savedIds}
      icon={JOB_ICONS[item.category] ?? 'work'}
      sign={!item.isOpen && <Badge tone="gray">{t('jobs.closed')}</Badge>}
      about={item.company}
      price={salaryOf(item).join('–')}
      per={SALARY_PER[item.salaryPer]}
      badge={EMPLOYMENT_TYPES[item.employmentType]}
      facts={[
        { icon: 'work', text: EXPERIENCE[item.experience] },
        {
          icon: 'calendar_month',
          text: item.isOpen && item.deadline && t('jobs.applyByDay', { day: formatShortDay(item.deadline) }),
        },
      ]}
      place={localityName(item.locality)}
      time={timeAgo(item.postedAt)}
      action={
        item.isOpen && (
          <Button
            to={page}
            state={{ isApplying: true }}
            size="sm"
            className="min-h-9 flex-1"
            aria-label={t('jobs.applyForTitle', { title: item.title })}
          >
            {t('jobs.apply')}
          </Button>
        )
      }
    />
  );
}
