import { TextLink } from '../../../components/Button.jsx';
import { can } from '../../../lib/access.js';
import { formatDay } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { moduleOf } from '../../../lib/access.js';
import { SECTION } from '../nav.js';
import { BarList, TimeChart } from '../ui/charts.jsx';
import { DownloadButton } from '../ui/DownloadButton.jsx';
import { AdminHead, Loaded, Panel } from '../ui/parts.jsx';
import { PERIOD, PeriodPicker } from '../ui/PeriodPicker.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { Since } from './OverviewPage.jsx';
import { say, t } from '../../../i18n/t.js';

/** [title, what it shows, [name, the API's series]...] */
const CHARTS = [
  ['admin.registrations', 'admin.accountsCreatedEachDay', ['admin.newUsers', 'registrations']],
  ['admin.dailyActiveUsers', 'admin.differentPeopleWhoUsedThe', ['admin.activeUsers', 'active']],
  ['admin.signIns', 'admin.successfulSignInsEachDay', ['admin.signIns', 'logins']],
  [
    'admin.viewsAndSearches',
    'admin.itemsOpenedAndSearchesMade',
    ['admin.views', 'views'],
    ['admin.searches', 'searches'],
  ],
  [
    'navigation.community',
    'admin.postsAndCommentsEachDay',
    ['common.posts', 'posts'],
    ['common.comments2', 'comments'],
  ],
  ['common.listings', 'admin.buyAndSellAndRentals', ['common.listings', 'listings']],
  ['admin.businessRegistrations', 'admin.placesAddedEachDayShops', ['admin.places', 'places']],
  ['common.jobs', 'admin.jobsPostedEachDay', ['common.jobs', 'jobs']],
  ['admin.eventsAndOffers', 'admin.addedEachDay', ['common.events', 'events'], ['common.offers', 'offers']],
  [
    'admin.reportsAndModeration',
    'admin.reportsMadeAndWhatStaff',
    ['admin.reports', 'reports'],
    ['admin.staffActions', 'moderation'],
  ],
];

const modulesOf = (rows) =>
  rows.map(({ module, count }) => ({
    key: module,
    name: module === 'home' ? t('admin.homePage') : (SECTION[module]?.label ?? module),
    count,
  }));
const linked = (rows, to) =>
  rows.map((row) => ({
    key: row.id,
    name: row.name,
    count: row.count,
    content: <TextLink to={to(row)}>{row.name}</TextLink>,
  }));

export function AnalyticsPage() {
  const { user } = useMe();
  const [period, setPeriod] = useListQuery(PERIOD);
  const query = useAdmin('/analytics', period);
  const mayExport = can(user, 'analytics.export');
  return (
    <>
      <AdminHead title={t('admin.analytics')} about={t('admin.howManaTenaliIsUsed')}>
        {mayExport && <DownloadButton path="/admin/analytics/export" query={period} />}
      </AdminHead>
      <PeriodPicker values={period} onChange={setPeriod} />
      <Loaded query={query} title={t('admin.analytics')}>
        {({ labels, series, months, rankings, first, last, trackedSince }) => (
          <>
            <p className="text-body font-semibold">
              {first === last
                ? formatDay(first)
                : t('common.fromTo', { from: formatDay(first), to: formatDay(last) })}
            </p>
            <Since day={trackedSince} />
            <div className="grid gap-4 xl:grid-cols-2">
              {say(CHARTS).map(([title, about, ...lines]) => (
                <Panel key={title} title={title} about={about}>
                  <TimeChart
                    title={title}
                    labels={labels}
                    series={lines.map(([name, key]) => ({ name, values: series[key] }))}
                  />
                </Panel>
              ))}
              <Panel title={t('admin.monthlyActiveUsers')} about={t('admin.differentPeopleEachMonthUp')}>
                <TimeChart
                  title={t('admin.monthlyActiveUsers')}
                  isBars
                  labels={months.map(({ label }) => label)}
                  series={[{ name: t('admin.activeUsers2'), values: months.map(({ count }) => count) }]}
                />
              </Panel>
              <Panel title={t('admin.mostUsedFeatures')} about={t('admin.howOftenEachListWas')}>
                <BarList
                  items={modulesOf(rankings.features)}
                  unit={t('admin.timesOpened')}
                  empty={t('admin.nothingWasCountedInThese')}
                />
              </Panel>
              <Panel title={t('admin.popularCategories')} about={t('admin.whatPeopleAdded')}>
                <BarList
                  items={modulesOf(rankings.added)}
                  unit={t('counts.added')}
                  empty={t('admin.nothingWasAddedInThese')}
                />
              </Panel>
              <Panel title={t('admin.mostViewedBusinesses')} about={t('admin.shopsFoodHotelsAndServices')}>
                <BarList
                  items={linked(
                    rankings.businesses,
                    ({ id, kind, type }) => `/admin/${moduleOf(kind ?? 'place', type)}/${id}`,
                  )}
                  unit={t('counts.views')}
                  empty={t('admin.noViewsWereCountedIn')}
                />
              </Panel>
              <Panel title={t('admin.mostViewedListings')}>
                <BarList
                  items={linked(
                    rankings.listings,
                    ({ id, type }) => `/admin/${moduleOf('listing', type)}/${id}`,
                  )}
                  unit={t('counts.views')}
                  empty={t('admin.noViewsWereCountedIn')}
                />
              </Panel>
              {rankings.people && (
                <Panel title={t('admin.mostActiveUsers')} about={t('admin.byPostsCommentsAndListings')}>
                  <BarList
                    items={linked(rankings.people, ({ id }) => `/admin/users/${id}`)}
                    unit={t('counts.added')}
                    empty={t('admin.nobodyAddedAnythingInThese')}
                  />
                </Panel>
              )}
            </div>
          </>
        )}
      </Loaded>
    </>
  );
}
