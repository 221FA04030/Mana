import { useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { ContactLinks } from '../../components/ContactLinks.jsx';
import { DeleteButton } from '../../components/DeleteButton.jsx';
import { FactGrid, Highlights, ItemActions, MapCard } from '../../components/DetailCards.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { FormError } from '../../components/Field.jsx';
import { Gallery } from '../../components/Gallery.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Notice } from '../../components/Notice.jsx';
import { Description, DetailLayout, Page, Part } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { PickRail } from '../../components/PickRail.jsx';
import { ReportButton } from '../../components/ReportButton.jsx';
import { LeadPrice } from '../../components/SummaryCard.jsx';
import {
  EMPLOYMENT_TYPES,
  EXPERIENCE,
  JOB_CATEGORIES,
  JOB_ICONS,
  SALARY_PER,
  salaryOf,
} from '../../config/jobs.js';
import { localityName } from '../../config/localities.js';
import { formatDay, formatPhone } from '../../lib/format.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { LeafyTop } from '../providers/ProviderBackdrop.jsx';
import { isLive, KINDS } from '../review/kinds.js';
import { ReviewTools } from '../review/ReviewTools.jsx';
import { useReviewed } from '../review/useReviewed.js';
import { ApplyDialog } from './ApplyDialog.jsx';
import { JobCard } from './JobCard.jsx';
import { JobTools } from './JobTools.jsx';
import { useWithdraw } from './useJob.js';
import { t } from '../../i18n/t.js';

const linesOf = (text) => (text ?? '').split('\n').filter((line) => line.trim());

/** What the employer wrote one to a line: duties, or what they ask for. */
const Points = ({ title, text }) => {
  const lines = linesOf(text);
  if (!lines.length) return null;
  return (
    <Part title={title}>
      <ul className="flex max-w-prose flex-col gap-2 text-reading leading-snug">
        {lines.map((line, i) => (
          <li key={i} className="flex gap-2">
            <Icon name="check" size={18} className="mt-0.5 text-brand-green" />
            <span className="min-w-0 break-words">{line}</span>
          </li>
        ))}
      </ul>
    </Part>
  );
};

const canSave = (job) => !job.isMine && isLive(job);

/** Apply here or on the employer's page, or when this person already did. */
function Applying({ job }) {
  const { state } = useLocation();
  const navigate = useNavigate();
  const canApply = canSave(job) && job.isOpen && !job.appliedAt;
  const [isOpen, setOpen] = useState(Boolean(state?.isApplying && canApply && job.applyBy === 'mana'));
  // Coming back to this page later must not open the form again.
  const close = () => {
    setOpen(false);
    if (state?.isApplying) navigate('.', { replace: true, state: null });
  };
  const withdraw = useWithdraw(job.id);
  if (job.appliedAt)
    return (
      <div className="flex flex-col gap-2">
        <Notice tone="green">{t('jobs.youAppliedOnDay', { day: formatDay(job.appliedAt) })}</Notice>
        <div className="flex">
          <DeleteButton
            what={t('jobs.yourApplication')}
            isBusy={withdraw.isPending}
            onConfirm={() => withdraw.mutate()}
          />
        </div>
        <FormError error={withdraw.error} />
      </div>
    );
  if (!canApply) return null;
  if (job.applyBy === 'link')
    return (
      <div>
        <Button href={job.applyUrl} target="_blank" rel="noreferrer nofollow" size="lg" className="w-full">
          {t('jobs.applyNow')}
        </Button>
        <p className="mt-1 text-center text-small text-ink-muted">
          {t('common.opensHostname', { hostname: new URL(job.applyUrl).hostname })}
        </p>
      </div>
    );
  return (
    <>
      <Button size="lg" className="w-full" aria-haspopup="dialog" onClick={() => setOpen(true)}>
        {t('jobs.applyNow')}
      </Button>
      {isOpen && <ApplyDialog job={job} onClose={close} />}
    </>
  );
}

function Job({ job }) {
  const { company, locality, address } = job;
  const salary = salaryOf(job);
  const type = { icon: JOB_ICONS[job.category] ?? 'work', tile: 'green' };
  return (
    <DetailLayout media={<Gallery photos={job.photos} name={company} type={type} hasDots />}>
      {!job.isOpen && (
        <Notice>
          {t(job.closedAs === 'filled' ? 'jobs.thisJobHasBeenFilled' : 'jobs.thisJobNoLongerTakes')}
        </Notice>
      )}
      <ReviewTools item={job} kind={KINDS.job} />
      {job.isMine && isLive(job) && <JobTools job={job} />}
      <div className="flex min-w-0 flex-col gap-1">
        <SectionHeading>
          {t('listings.whatInPlace', { what: company, place: localityName(locality) })}
        </SectionHeading>
        {salary.length > 0 && (
          <LeadPrice per={SALARY_PER[job.salaryPer]}>
            {salary.length > 1 ? t('common.fromTo', { from: salary[0], to: salary[1] }) : salary[0]}
          </LeadPrice>
        )}
      </div>
      <Highlights
        facts={[
          { icon: 'work', label: t('jobs.employmentType'), value: EMPLOYMENT_TYPES[job.employmentType] },
          { icon: 'star', label: t('jobs.experience'), value: EXPERIENCE[job.experience] },
          { icon: type.icon, label: t('common.category'), value: JOB_CATEGORIES[job.category] },
        ]}
      />
      <Applying job={job} />
      <Part title={t('jobs.aboutTheJob')}>
        <Description>{job.description}</Description>
      </Part>
      <Points title={t('jobs.responsibilities')} text={job.responsibilities} />
      <Points title={t('jobs.qualifications')} text={job.qualifications} />
      <Part title={t('common.details')}>
        <FactGrid
          facts={[
            { icon: 'schedule', label: t('jobs.workingHours'), value: job.workingHours },
            {
              icon: 'event',
              label: t('jobs.lastDayToApply'),
              value: job.deadline && formatDay(job.deadline),
            },
            { icon: 'today', label: t('jobs.posted'), value: formatDay(job.postedAt) },
          ]}
        />
      </Part>
      <Part title={t('jobs.aboutTheEmployer')}>
        <FactGrid
          facts={[
            { icon: 'storefront', label: t('jobs.company'), value: company },
            { icon: 'call', label: t('common.phone'), value: job.phone && formatPhone(job.phone) },
            {
              icon: 'mail',
              label: t('jobs.email'),
              value: job.email && (
                <a href={`mailto:${job.email}`} className="break-all text-brand-green hover:underline">
                  {job.email}
                </a>
              ),
            },
          ]}
        />
        <MapCard name={company} where={[address, locality]} />
        {(job.phone || address) && (
          <ContactLinks
            phone={job.phone}
            where={address ? [company, address, locality] : []}
            isMain={false}
          />
        )}
      </Part>
      {canSave(job) && (
        <div className="flex">
          <ReportButton kind="job" targetId={job.id} />
        </div>
      )}
    </DetailLayout>
  );
}

export function JobPage() {
  const { id } = useParams();
  const job = useReviewed(KINDS.job, id);
  usePageTitle(job.data?.title ?? t('common.jobs'));
  return (
    <Page>
      <LeafyTop />
      <PageTop
        title={job.isPending ? '' : (job.data?.title ?? t('common.jobs'))}
        actions={
          job.data && (
            <ItemActions kind={canSave(job.data) ? 'job' : undefined} item={job.data} path={`/jobs/${id}`} />
          )
        }
      />
      <DetailState
        query={job}
        icon="work"
        missing={t('jobs.thisJobIsNoLonger')}
        back={{ to: '/jobs', label: t('jobs.seeAllJobs') }}
      >
        {(data) => (
          <>
            <Job key={data.id} job={data} />
            <PickRail
              title={t('jobs.moreJobs')}
              icon="work"
              queryKey={['jobs']}
              path="/jobs"
              query={{ category: data.category }}
              keep={(item) => item.id !== data.id}
            >
              {(item) => <JobCard item={item} isWide={false} />}
            </PickRail>
          </>
        )}
      </DetailState>
    </Page>
  );
}
