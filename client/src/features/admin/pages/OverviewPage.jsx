import { TextLink } from '../../../components/Button.jsx';
import { todayInTenali } from '../../../lib/tenaliTime.js';
import { formatDay } from '../../../lib/format.js';
import { can } from '../../../lib/access.js';
import { useMe } from '../../auth/useAuth.js';
import { itemFor, mayOpen, SECTION, SECTIONS } from '../nav.js';
import { AdminHead, Loaded, MetricCard, Panel } from '../ui/parts.jsx';
import { BarList, TimeChart } from '../ui/charts.jsx';
import { PERIOD, PeriodPicker, versusOf } from '../ui/PeriodPicker.jsx';
import { useAdmin, useListQuery } from '../useAdmin.jsx';
import { formatNumber } from '../words.js';

/** Cards about people and work; every module's card comes from its menu item. */
const cards = () => {
  const today = todayInTenali();
  return {
    users: { label: 'Total users', icon: 'group', to: '/admin/users' },
    activeToday: {
      label: 'Active today',
      icon: 'person',
      to: '/admin/users?sort=active',
      versus: 'vs yesterday',
    },
    dau: { label: 'Daily active users (average)', icon: 'monitoring', to: '/admin/analytics' },
    wau: {
      label: 'Weekly active users',
      icon: 'monitoring',
      to: '/admin/analytics',
      versus: 'vs 7 days before',
    },
    mau: {
      label: 'Monthly active users',
      icon: 'monitoring',
      to: '/admin/analytics',
      versus: 'vs 30 days before',
    },
    newToday: {
      label: 'New users today',
      icon: 'person_add',
      to: `/admin/users?joinedFrom=${today}`,
      versus: 'vs all of yesterday',
    },
    newMonth: {
      label: 'New users this month',
      icon: 'person_add',
      to: `/admin/users?joinedFrom=${today.slice(0, 7)}-01`,
      versus: 'vs all of last month',
    },
    pending: { label: 'Pending approvals', icon: 'fact_check', to: '/admin/approvals' },
    reported: { label: 'Reported content', icon: 'flag', to: '/admin/reports' },
    suspended: { label: 'Suspended accounts', icon: 'block', to: '/admin/users?status=suspended' },
    ...Object.fromEntries(SECTIONS.map(({ key, label, icon, to }) => [key, { label, icon, to }])),
    community: { label: 'Community posts', icon: 'forum', to: '/admin/community' },
  };
};
const ABOUT_PEOPLE = ['users', 'activeToday', 'dau', 'wau', 'mau', 'newToday', 'newMonth'];
const ABOUT_WORK = ['pending', 'reported', 'suspended'];

function Card({ card, look, versus, user }) {
  const { value, added, previous, online } = card;
  const isOpen = mayOpen(user, itemFor(look.to.split('?')[0]) ?? {});
  const hasGrowth = added !== undefined;
  const notes = [
    hasGrowth && !(previous === 0 && added > 0) && `${formatNumber(added)} new`,
    online !== undefined && `${formatNumber(online)} online now`,
    previous === null && look.versus && 'Nothing earlier to compare with yet',
  ].filter(Boolean);
  return (
    <MetricCard
      label={look.label}
      icon={look.icon}
      value={value}
      to={isOpen ? look.to : undefined}
      change={
        previous === null
          ? undefined
          : { now: hasGrowth ? added : value, before: previous, versus: look.versus ?? versus }
      }
      note={notes.join(' · ') || undefined}
    />
  );
}

function Group({ title, keys, data, ...rest }) {
  const looks = cards();
  const shown = keys.flatMap((key) => data.cards.filter((card) => card.key === key));
  if (!shown.length) return null;
  return (
    <section aria-label={title} className="flex flex-col gap-2">
      <p className="text-body font-bold text-ink-muted">{title}</p>
      <ul className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {shown.map((card) => (
          <li key={card.key} className="min-w-0">
            <Card card={card} look={looks[card.key]} {...rest} />
          </li>
        ))}
      </ul>
    </section>
  );
}

export const Since = ({ day }) => (
  <p className="text-small text-ink-muted">
    {day
      ? `Active users, sign-ins, searches and views have been counted since ${formatDay(day)}. Earlier days are unknown, not zero.`
      : 'Active users, sign-ins, searches and views are counted from the first visit after this dashboard went live.'}
  </p>
);

function Charts({ period }) {
  const query = useAdmin('/analytics', period);
  return (
    <Loaded query={query} title="The charts">
      {({ labels, series, rankings }) => (
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title="New registrations" about="Accounts created each day">
            <TimeChart
              title="New registrations"
              labels={labels}
              series={[{ name: 'New users', values: series.registrations }]}
            />
          </Panel>
          <Panel title="Daily active users" about="Different people who used the site each day">
            <TimeChart
              title="Daily active users"
              labels={labels}
              series={[{ name: 'Active users', values: series.active }]}
            />
          </Panel>
          <Panel title="What people add" about="Posts, comments and listings each day">
            <TimeChart
              title="What people add"
              labels={labels}
              series={[
                { name: 'Posts', values: series.posts },
                { name: 'Comments', values: series.comments },
                { name: 'Listings', values: series.listings },
              ]}
            />
          </Panel>
          <Panel
            title="Added by category"
            about="In the chosen days"
            action={<TextLink to="/admin/analytics">All analytics</TextLink>}
          >
            <BarList
              unit="added"
              empty="Nothing was added in these days."
              items={rankings.added.map(({ module, count }) => ({
                key: module,
                name: SECTION[module].label,
                count,
              }))}
            />
          </Panel>
        </div>
      )}
    </Loaded>
  );
}

export function OverviewPage() {
  const { user } = useMe();
  const [period, setPeriod] = useListQuery(PERIOD);
  const overview = useAdmin('/overview', period);
  const shared = { user, versus: versusOf(period) };
  return (
    <>
      <AdminHead title="Dashboard" about={`Signed in as ${user.roleName}`} />
      <PeriodPicker values={period} onChange={setPeriod} />
      <Loaded query={overview} title="The numbers">
        {(data) => (
          <>
            <Group title="Needs attention" keys={ABOUT_WORK} data={data} {...shared} />
            <Group title="People" keys={ABOUT_PEOPLE} data={data} {...shared} />
            <Group title="Content" keys={SECTIONS.map(({ key }) => key)} data={data} {...shared} />
            <Since day={data.trackedSince} />
          </>
        )}
      </Loaded>
      {can(user, 'analytics.view') && <Charts period={period} />}
    </>
  );
}
