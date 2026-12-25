import { Button } from '../../components/Button.jsx';
import { Chips, toChips } from '../../components/Chips.jsx';
import { FeatureHead } from '../../components/FeatureHead.jsx';
import { Filters, ListHead } from '../../components/Filters.jsx';
import { WideCardSkeleton } from '../../components/GridCard.jsx';
import { Page } from '../../components/Page.jsx';
import { PagedList } from '../../components/PagedList.jsx';
import { PostButton } from '../../components/PostButton.jsx';
import { StateCard } from '../../components/StateCard.jsx';
import { WIDE_GRID } from '../../components/surfaces.js';
import { JOB_CATEGORIES, JOB_FILTERS, JOB_ICONS, JOB_SORTS } from '../../config/jobs.js';
import { useFilters, withFilter } from '../../lib/useFilters.js';
import { usePages } from '../../lib/usePages.js';
import { usePageTitle } from '../../lib/usePageTitle.js';
import { useSavedIds } from '../listings/useSavedIds.js';
import { JobCard } from './JobCard.jsx';
import { t } from '../../i18n/t.js';

const FILTERS = ['q', 'locality', 'category', 'employmentType', 'experience', 'minSalary', 'sort'];

/** Every open job, with its filters kept in the address. */
export function JobsPage() {
  usePageTitle(t('jobs.findJobsInTenali'));
  const [values, apply] = useFilters(FILTERS);
  const jobs = usePages(['jobs'], '/jobs', values);
  const savedIds = useSavedIds();
  const isFiltered = Object.keys(values).some((name) => name !== 'sort');
  return (
    <Page>
      <FeatureHead
        photo="bose-road"
        title={t('jobs.findJobsInTenali')}
        about={t('jobs.workAtShopsSchoolsAnd')}
      />
      <Filters
        noun={t('jobs.jobs')}
        placeholder={t('jobs.searchJobsCompanies')}
        filters={JOB_FILTERS}
        values={values}
        onApply={apply}
        hidden={['category']}
        isSheet
        isRound
        action={<PostButton to="/jobs/new">{t('jobs.postJob')}</PostButton>}
      />
      <Chips
        label={t('jobs.kindsOfJob')}
        look="compact"
        options={toChips(JOB_CATEGORIES, JOB_ICONS)}
        value={values.category}
        onPick={(value) => apply(withFilter(values, 'category', value))}
      />
      <ListHead
        title={JOB_CATEGORIES[values.category] ?? t('jobs.latestJobs')}
        sorts={JOB_SORTS}
        values={values}
        onApply={apply}
        isRound
      />
      <PagedList
        pages={jobs}
        className={WIDE_GRID}
        Skeleton={WideCardSkeleton}
        errorTitle={t('jobs.jobsDidntLoad')}
        empty={
          <StateCard
            icon="work"
            title={isFiltered ? t('common.nothingMatchesTheseFilters') : t('jobs.noJobsHereYet')}
            action={
              isFiltered ? (
                <Button onClick={() => apply({})} variant="quiet">
                  {t('common.showEverything')}
                </Button>
              ) : (
                <Button to="/jobs/new" variant="quiet">
                  {t('jobs.postAJob')}
                </Button>
              )
            }
          />
        }
      >
        {(item) => <JobCard item={item} savedIds={savedIds} />}
      </PagedList>
    </Page>
  );
}
