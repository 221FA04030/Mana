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

/** [title, what it shows, [name, the API's series]...] */
const CHARTS = [
  ['Registrations', 'Accounts created each day', ['New users', 'registrations']],
  ['Daily active users', 'Different people who used the site each day', ['Active users', 'active']],
  ['Sign-ins', 'Successful sign-ins each day', ['Sign-ins', 'logins']],
  [
    'Views and searches',
    'Items opened and searches made; never who, or the words',
    ['Views', 'views'],
    ['Searches', 'searches'],
  ],
  ['Community', 'Posts and comments each day', ['Posts', 'posts'], ['Comments', 'comments']],
  ['Listings', 'Buy & Sell and rentals added each day', ['Listings', 'listings']],
  ['Business registrations', 'Places added each day: shops, food, hotels and services', ['Places', 'places']],
  ['Events and offers', 'Added each day', ['Events', 'events'], ['Offers', 'offers']],
  [
    'Reports and moderation',
    'Reports made, and what staff did',
    ['Reports', 'reports'],
    ['Staff actions', 'moderation'],
  ],
];

const modulesOf = (rows) =>
  rows.map(({ module, count }) => ({
    key: module,
    name: module === 'home' ? 'Home page' : (SECTION[module]?.label ?? module),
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
      <AdminHead title="Analytics" about="How Mana Tenali is used, day by day">
        {mayExport && <DownloadButton path="/admin/analytics/export" query={period} />}
      </AdminHead>
      <PeriodPicker values={period} onChange={setPeriod} />
      <Loaded query={query} title="Analytics">
        {({ labels, series, months, rankings, first, last, trackedSince }) => (
          <>
            <p className="text-body font-semibold">
              {first === last ? formatDay(first) : `${formatDay(first)} to ${formatDay(last)}`}
            </p>
            <Since day={trackedSince} />
            <div className="grid gap-4 xl:grid-cols-2">
              {CHARTS.map(([title, about, ...lines]) => (
                <Panel key={title} title={title} about={about}>
                  <TimeChart
                    title={title}
                    labels={labels}
                    series={lines.map(([name, key]) => ({ name, values: series[key] }))}
                  />
                </Panel>
              ))}
              <Panel title="Monthly active users" about="Different people each month, up to the last year">
                <TimeChart
                  title="Monthly active users"
                  isBars
                  labels={months.map(({ label }) => label)}
                  series={[{ name: 'Active users', values: months.map(({ count }) => count) }]}
                />
              </Panel>
              <Panel title="Most used features" about="How often each list was opened">
                <BarList
                  items={modulesOf(rankings.features)}
                  unit="times opened"
                  empty="Nothing was counted in these days."
                />
              </Panel>
              <Panel title="Popular categories" about="What people added">
                <BarList
                  items={modulesOf(rankings.added)}
                  unit="added"
                  empty="Nothing was added in these days."
                />
              </Panel>
              <Panel title="Most viewed businesses" about="Shops, food, hotels and services">
                <BarList
                  items={linked(
                    rankings.businesses,
                    ({ id, type }) => `/admin/${moduleOf('place', type)}/${id}`,
                  )}
                  unit="views"
                  empty="No views were counted in these days."
                />
              </Panel>
              <Panel title="Most viewed listings">
                <BarList
                  items={linked(
                    rankings.listings,
                    ({ id, type }) => `/admin/${moduleOf('listing', type)}/${id}`,
                  )}
                  unit="views"
                  empty="No views were counted in these days."
                />
              </Panel>
              {rankings.people && (
                <Panel title="Most active users" about="By posts, comments and listings added">
                  <BarList
                    items={linked(rankings.people, ({ id }) => `/admin/users/${id}`)}
                    unit="added"
                    empty="Nobody added anything in these days."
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
