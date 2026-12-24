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
import { fromServer, t } from '../../../i18n/t.js';

/** Cards about people and work; every module's card comes from its menu item. */
const cards = () => {
  const today = todayInTenali();
  return {
    users: { label: t('admin.totalUsers'), icon: 'group', to: '/admin/users' },
    activeToday: {
      label: t('admin.activeToday'),
      icon: 'person',
      to: '/admin/users?sort=active',
      versus: t('admin.vsYesterday'),
    },
    dau: { label: t('admin.dailyActiveUsersAverage'), icon: 'monitoring', to: '/admin/analytics' },
    wau: {
      label: t('admin.weeklyActiveUsers'),
      icon: 'monitoring',
      to: '/admin/analytics',
      versus: t('admin.vs7DaysBefore'),
    },
    mau: {
      label: t('admin.monthlyActiveUsers'),
      icon: 'monitoring',
      to: '/admin/analytics',
      versus: t('admin.vs30DaysBefore'),
    },
    newToday: {
      label: t('admin.newUsersToday'),
      icon: 'person_add',
      to: `/admin/users?joinedFrom=${today}`,
      versus: t('admin.vsAllOfYesterday'),
    },
    newMonth: {
      label: t('admin.newUsersThisMonth'),
      icon: 'person_add',
      to: `/admin/users?joinedFrom=${today.slice(0, 7)}-01`,
      versus: t('admin.vsAllOfLastMonth'),
    },
    pending: { label: t('admin.pendingApprovals'), icon: 'fact_check', to: '/admin/approvals' },
    reported: { label: t('admin.reportedContent'), icon: 'flag', to: '/admin/reports' },
    suspended: { label: t('admin.suspendedAccounts'), icon: 'block', to: '/admin/users?status=suspended' },
    ...Object.fromEntries(SECTIONS.map(({ key, label, icon, to }) => [key, { label, icon, to }])),
    community: { label: t('admin.communityPosts'), icon: 'forum', to: '/admin/community' },
  };
};
const ABOUT_PEOPLE = ['users', 'activeToday', 'dau', 'wau', 'mau', 'newToday', 'newMonth'];
const ABOUT_WORK = ['pending', 'reported', 'suspended'];

function Card({ card, look, versus, user }) {
  const { value, added, previous, online } = card;
  const isOpen = mayOpen(user, itemFor(look.to.split('?')[0]) ?? {});
  const hasGrowth = added !== undefined;
  const notes = [
    hasGrowth && !(previous === 0 && added > 0) && t('admin.countNew', { count: formatNumber(added) }),
    online !== undefined && t('admin.onlineOnlineNow', { online: formatNumber(online) }),
    previous === null && look.versus && t('admin.nothingEarlierToCompareWith'),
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
      ? t('admin.activeUsersSignInsSearches', { day: formatDay(day) })
      : t('admin.activeUsersSignInsSearches2')}
  </p>
);

function Charts({ period }) {
  const query = useAdmin('/analytics', period);
  return (
    <Loaded query={query} title={t('admin.theCharts')}>
      {({ labels, series, rankings }) => (
        <div className="grid gap-4 xl:grid-cols-2">
          <Panel title={t('admin.newRegistrations')} about={t('admin.accountsCreatedEachDay')}>
            <TimeChart
              title={t('admin.newRegistrations')}
              labels={labels}
              series={[{ name: t('admin.newUsers2'), values: series.registrations }]}
            />
          </Panel>
          <Panel title={t('admin.dailyActiveUsers')} about={t('admin.differentPeopleWhoUsedThe')}>
            <TimeChart
              title={t('admin.dailyActiveUsers')}
              labels={labels}
              series={[{ name: t('admin.activeUsers2'), values: series.active }]}
            />
          </Panel>
          <Panel title={t('admin.whatPeopleAdd')} about={t('admin.postsCommentsAndListingsEach')}>
            <TimeChart
              title={t('admin.whatPeopleAdd')}
              labels={labels}
              series={[
                { name: t('admin.posts2'), values: series.posts },
                { name: t('common.comments'), values: series.comments },
                { name: t('admin.listings2'), values: series.listings },
              ]}
            />
          </Panel>
          <Panel
            title={t('admin.addedByCategory')}
            about={t('admin.inTheChosenDays')}
            action={<TextLink to="/admin/analytics">{t('admin.allAnalytics')}</TextLink>}
          >
            <BarList
              unit={t('counts.added')}
              empty={t('admin.nothingWasAddedInThese')}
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
      <AdminHead
        title={t('admin.dashboard')}
        about={t('admin.signedInAsRolename', { roleName: fromServer(user.roleName) })}
      />
      <PeriodPicker values={period} onChange={setPeriod} />
      <Loaded query={overview} title={t('admin.theNumbers')}>
        {(data) => (
          <>
            <Group title={t('admin.needsAttention')} keys={ABOUT_WORK} data={data} {...shared} />
            <Group title={t('admin.people')} keys={ABOUT_PEOPLE} data={data} {...shared} />
            <Group title={t('admin.content')} keys={SECTIONS.map(({ key }) => key)} data={data} {...shared} />
            <Since day={data.trackedSince} />
          </>
        )}
      </Loaded>
      {can(user, 'analytics.view') && <Charts period={period} />}
    </>
  );
}
