import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { NotFoundPage } from '../../app/ErrorPages.jsx';
import { Badge } from '../../components/Badge.jsx';
import { Button } from '../../components/Button.jsx';
import { DetailState } from '../../components/DetailState.jsx';
import { SectionHeading } from '../../components/Heading.jsx';
import { Icon } from '../../components/Icon.jsx';
import { Page } from '../../components/Page.jsx';
import { PageTop } from '../../components/PageTop.jsx';
import { Photo } from '../../components/Photo.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { cardClass } from '../../components/surfaces.js';
import { apiGet } from '../../lib/api.js';
import { showToast } from '../../lib/toast.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { stepsOf, SUBMITTED, toSubmission } from './submission.js';
import { SuccessScreen } from './SuccessScreen.jsx';
import { Timeline } from './Timeline.jsx';
import { t } from '../../i18n/t.js';

const CHECK_EVERY = 15_000;

function StatusBadge({ submission: { isPending, isRefused, status } }) {
  if (isPending) return <Badge tone="amber">{t('common.pendingApproval')}</Badge>;
  if (isRefused)
    return <Badge tone="red">{status === 'hidden' ? t('common.hidden') : t('common.rejected')}</Badge>;
  return <Badge tone="green">{t('common.approved')}</Badge>;
}

/** Says so when an admin decides while the page is open, and has the list that shows it read again. */
function useDecision({ status, isPending, isRefused, noun }, list) {
  const client = useQueryClient();
  const before = useRef(status);
  useEffect(() => {
    const wasPending = before.current === 'pending';
    before.current = status;
    if (!wasPending || isPending) return;
    if (isRefused)
      showToast(
        'error',
        t('submissions.yourNounWasNotApproved', { noun }),
        t('submissions.theReasonIsOnThis'),
      );
    else
      showToast(
        'success',
        t('submissions.yourNounIsApproved', { noun }),
        t('submissions.anAdminHasCheckedAnd'),
      );
    for (const key of [list, 'home', 'notifications']) client.invalidateQueries({ queryKey: [key] });
  }, [status, isPending, isRefused, noun, list, client]);
}

function Submission({ submission, list }) {
  const navigate = useNavigate();
  const { state } = useLocation();
  useDecision(submission, list);
  const { name, photo, note, page, isPending, isLive, isRefused, canResend, wasChecked, tab } = submission;
  return (
    <>
      <div className={`flex items-center gap-3 p-3 ${cardClass}`}>
        <Photo src={photo} icon="description" tile="green" className="h-16 w-16 rounded-control" />
        <div className="flex min-w-0 flex-col items-start gap-1.5">
          <p className="line-clamp-2 text-reading leading-tight font-bold break-words">{name}</p>
          {wasChecked ? (
            <StatusBadge submission={submission} />
          ) : (
            <Badge tone="green">{t('common.live')}</Badge>
          )}
        </div>
      </div>
      {isRefused && (
        <section
          aria-labelledby="reason-title"
          className="flex flex-col gap-2 rounded-card border border-coral-red/30 bg-coral-flash p-4 text-coral-deep"
        >
          <SectionHeading id="reason-title">{t('submissions.whyItWasNotApproved')}</SectionHeading>
          <p className="text-reading break-words whitespace-pre-line">
            {note || t('submissions.theAdminDidNotGive')}
          </p>
          <p className="text-body">
            {canResend ? t('submissions.makeTheChangesAndSend') : t('submissions.thisOneCannotBeSent')}
          </p>
        </section>
      )}
      <section aria-labelledby="progress-title" className={`flex flex-col gap-5 p-4 ${cardClass}`}>
        <SectionHeading id="progress-title">{t('submissions.trackYourSubmission')}</SectionHeading>
        <Timeline steps={stepsOf(submission)} />
        {isPending && <p className="text-small text-ink-muted">{t('submissions.thisPageUpdatesByItself')}</p>}
      </section>
      <div className="flex flex-col gap-2.5">
        {canResend && (
          <Button to={`${page}/edit`} size="lg">
            <Icon name="edit" size={18} />
            {t('submissions.editAndResubmit')}
          </Button>
        )}
        <Button to={page} size="lg" variant={isLive ? 'primary' : 'quiet'}>
          {isLive ? t('submissions.viewItLive') : t('common.viewDetails')}
        </Button>
        <Button to={`/activity?tab=${tab}`} size="lg" variant="quiet">
          {t('submissions.goToMyActivity')}
        </Button>
      </div>
      {state?.justSent && !isRefused && (
        <SuccessScreen
          submission={submission}
          onClose={() => navigate('.', { replace: true, state: null })}
        />
      )}
    </>
  );
}

function Tracked({ kind, id }) {
  const { api, key, list } = SUBMITTED[kind];
  usePageTitle(t('submissions.submissionStatus'));
  const item = useQuery({
    queryKey: [key, id],
    queryFn: async ({ signal }) => (await apiGet(`${api}/${id}`, { signal })).data,
    staleTime: 0,
    refetchInterval: CHECK_EVERY,
  });
  return (
    <Page width="reading">
      <PageTop title={t('submissions.submissionStatus2')} />
      <DetailState
        query={item}
        icon="description"
        missing={t('submissions.thisSubmissionIsNoLonger')}
        back={{ to: '/activity', label: t('submissions.goToMyActivity') }}
      >
        {(data) =>
          data.isMine ? (
            <Submission submission={toSubmission(kind, data)} list={list} />
          ) : (
            <StateCard icon="description" title={t('submissions.onlyItsOwnerCanFollow')} />
          )
        }
      </DetailState>
    </Page>
  );
}

/** /submissions/:kind/:id: where something the person sent in stands, straight from the API. */
export function SubmissionPage() {
  const { kind, id } = useParams();
  if (!Object.hasOwn(SUBMITTED, kind)) return <NotFoundPage />;
  return <Tracked key={`${kind}-${id}`} kind={kind} id={id} />;
}
