import { useNavigate } from 'react-router-dom';
import { Button } from '../../../components/Button.jsx';
import { Field, Form, FormError } from '../../../components/Field.jsx';
import { LocalitySelect } from '../../../components/LocalitySelect.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { formatDay, timeAgo } from '../../../lib/format.js';
import { useMe } from '../../auth/useAuth.js';
import { DataTable, NameCell } from '../ui/DataTable.jsx';
import { AdminHead, FilterBar, Loaded, Pager, Panel, StatusBadge } from '../ui/parts.jsx';
import { useAdmin, useAdminAction, useListQuery } from '../useAdmin.jsx';
import { formatNumber, USER_STATUS } from '../words.js';
import { fromServer, t, words } from '../../../i18n/t.js';

const FILTERS = ['q', 'role', 'status', 'verified', 'joinedFrom', 'joinedTo', 'sort'];
export const MEMBER_ROLES = words({ user: 'admin.user', owner: 'admin.businessOwner' });

/** Role names by key. Without permission to see roles, only the built-in words are known. */
export function useRoleNames() {
  const { user } = useMe();
  const { data } = useAdmin('/roles', {}, { enabled: can(user, 'roles.view') });
  return {
    ...MEMBER_ROLES,
    ...Object.fromEntries((data?.data.roles ?? []).map(({ key, name }) => [key, name])),
  };
}
export const roleName = (names, key) =>
  fromServer(names[key]) ?? key.replace(/^custom_/, '').replace(/_/g, ' ');

export function UsersPage() {
  const { user } = useMe();
  const [values, set] = useListQuery(FILTERS);
  const users = useAdmin('/users', values);
  const roles = useRoleNames();
  const columns = [
    {
      label: t('common.name'),
      isMain: true,
      cell: (row) => (
        <NameCell
          isRound
          to={`/admin/users/${row.id}`}
          name={row.name}
          about={row.email}
          imageUrl={row.avatarUrl}
          icon="person_fill"
        />
      ),
    },
    { label: t('admin.role'), cell: (row) => roleName(roles, row.role) },
    { label: t('admin.status'), cell: (row) => <StatusBadge status={row.status} words={USER_STATUS} /> },
    { label: t('common.verified'), cell: (row) => (row.isVerified ? t('common.yes') : t('common.no')) },
    { label: t('common.posts'), isNumber: true, cell: (row) => formatNumber(row.postCount) },
    { label: t('admin.joined'), cell: (row) => formatDay(row.createdAt) },
    {
      label: t('admin.lastActive'),
      cell: (row) =>
        row.isOnline
          ? t('admin.onlineNow')
          : row.lastActiveAt
            ? timeAgo(row.lastActiveAt)
            : t('admin.notSeenYet'),
    },
  ];
  return (
    <>
      <AdminHead title={t('admin.users')} about={t('admin.everyoneWithAnAccount')}>
        {can(user, 'users.create') && <Button to="/admin/users/new">{t('admin.addAUser')}</Button>}
      </AdminHead>
      <FilterBar
        values={values}
        onChange={set}
        searchLabel={t('admin.searchUsers')}
        fields={[
          { name: 'role', label: t('admin.role'), options: { '': t('admin.anyRole'), ...roles } },
          {
            name: 'status',
            label: t('admin.status'),
            options: {
              '': t('admin.anyStatus'),
              active: t('common.active'),
              suspended: t('admin.suspended'),
            },
          },
          {
            name: 'verified',
            label: t('admin.verification'),
            options: { '': t('common.any'), yes: t('common.verified'), no: t('admin.notVerified') },
          },
          { name: 'joinedFrom', label: t('admin.joinedFrom'), type: 'date' },
          { name: 'joinedTo', label: t('admin.joinedUntil'), type: 'date' },
          {
            name: 'sort',
            label: t('common.order'),
            options: { '': t('admin.newest'), oldest: t('admin.oldest'), active: t('admin.lastActive') },
          },
        ]}
      />
      <Loaded query={users} title={t('admin.theUsers')}>
        {(data, { meta }) =>
          data.length ? (
            <>
              <DataTable label={t('admin.users')} columns={columns} rows={data} />
              <Pager meta={meta} onPage={(page) => set({ page })} />
            </>
          ) : (
            <StateCard icon="group" title={t('admin.nobodyMatchesThis')} />
          )
        }
      </Loaded>
    </>
  );
}

export function NewUserPage() {
  const navigate = useNavigate();
  const create = useAdminAction(
    (body) => apiSend('POST', '/admin/users', body),
    t('admin.accountCreatedSuccessfully'),
  );
  const errors = create.error?.fields ?? {};
  function onSubmit(event) {
    event.preventDefault();
    const { locality, ...form } = Object.fromEntries(new FormData(event.currentTarget));
    create.mutate(
      { ...form, locality: locality || undefined },
      { onSuccess: ({ data }) => navigate(`/admin/users/${data.id}`, { replace: true }) },
    );
  }
  return (
    <>
      <AdminHead title={t('admin.addAUser')} about={t('admin.theyStartAsAnOrdinary')} />
      <Panel className="max-w-form">
        <Form onSubmit={onSubmit}>
          <Field label={t('common.name')} name="name" maxLength={60} autoComplete="off" error={errors.name} />
          <Field
            label={t('common.email')}
            name="email"
            type="email"
            autoComplete="off"
            error={errors.email}
          />
          <Field
            label={t('admin.firstPassword')}
            name="password"
            type="password"
            autoComplete="new-password"
            hint={t('admin.atLeast8CharactersAsk')}
            error={errors.password}
          />
          <LocalitySelect emptyLabel={t('common.notSet')} error={errors.locality} />
          <FormError error={create.error} />
          <Button type="submit" size="lg" isBusy={create.isPending}>
            {t('admin.createAccount')}
          </Button>
        </Form>
      </Panel>
    </>
  );
}
