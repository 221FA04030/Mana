import { useParams } from 'react-router-dom';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { Icon } from '../../components/Icon.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { cardClass, WIDE_GRID } from '../../components/surfaces.js';
import { formatDay, formatPhone } from '../../lib/format.js';
import { usePages } from '../../lib/usePages.js';
import { SignedIn } from '../account/SignedIn.jsx';
import { KINDS } from '../review/kinds.js';
import { useReviewed } from '../review/useReviewed.js';
import { t } from '../../i18n/t.js';

const Line = ({ icon, children }) => (
  <p className="flex min-w-0 items-center gap-2 text-body">
    <Icon name={icon} size={18} className="text-brand-green" />
    <span className="min-w-0 break-words">{children}</span>
  </p>
);

/** One applicant: who they are, what they wrote, and the ways to answer. */
const Application = ({ item: { name, email, phone, message, resumeUrl, at } }) => (
  <article className={`flex h-full flex-col gap-2.5 p-4 ${cardClass}`}>
    <div>
      <h3 className="text-reading leading-tight font-bold break-words">{name}</h3>
      <p className="text-small text-ink-muted">{t('jobs.appliedOnDay', { day: formatDay(at) })}</p>
    </div>
    <Line icon="call">{formatPhone(phone)}</Line>
    <Line icon="mail">{email}</Line>
    {message && <p className="text-body break-words whitespace-pre-line text-ink-muted">{message}</p>}
    <div className="mt-auto flex flex-wrap gap-2 pt-1">
      <Button href={`tel:${phone}`} className="min-h-9">
        <Icon name="call" size={16} />
        {t('common.call')}
      </Button>
      <Button href={`mailto:${email}`} variant="quiet" className="min-h-9">
        <Icon name="mail" size={16} />
        {t('jobs.email')}
      </Button>
      {resumeUrl && (
        <Button
          href={resumeUrl}
          target="_blank"
          rel="noreferrer nofollow"
          variant="quiet"
          className="min-h-9"
        >
          <Icon name="description" size={16} />
          {t('jobs.resume')}
        </Button>
      )}
    </div>
  </article>
);

function Applications({ job }) {
  const pages = usePages(['jobs', 'applications', job.id], `/jobs/${job.id}/applications`);
  return (
    <>
      <p className="text-body break-words text-ink-muted">
        {t('jobs.titleAtCompany', { title: job.title, company: job.company })}
      </p>
      <PagedList
        pages={pages}
        className={WIDE_GRID}
        errorTitle={t('jobs.applicationsDidntLoad')}
        empty={
          <StateCard icon="group" title={t('jobs.nobodyHasAppliedYet')}>
            {t('jobs.weTellYouWhenSomeone')}
          </StateCard>
        }
      >
        {(item) => <Application item={item} />}
      </PagedList>
    </>
  );
}

function OwnJob({ id }) {
  return (
    <DetailState
      query={useReviewed(KINDS.job, id)}
      icon="work"
      missing={t('jobs.thisJobIsNoLonger')}
      back={{ to: '/activity?tab=jobs', label: t('review.goToActivity') }}
    >
      {(job) =>
        job.isMine ? (
          <Applications job={job} />
        ) : (
          <StateCard icon="lock" title={t('jobs.onlyThePersonWhoPosted')} />
        )
      }
    </DetailState>
  );
}

/** /jobs/:id/applications: for the person who posted the job. */
export function ApplicationsPage() {
  const { id } = useParams();
  return (
    <SignedIn title={t('jobs.applications')} icon="work" reason={t('jobs.signInToSeeWho')}>
      {() => <OwnJob key={id} id={id} />}
    </SignedIn>
  );
}
