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

const FILTERS = ['q', 'role', 'status', 'verified', 'joinedFrom', 'joinedTo', 'sort'];
export const MEMBER_ROLES = { user: 'User', owner: 'Business owner' };

/** Role names by key. Without permission to see roles, only the built-in words are known. */
export function useRoleNames() {
  const { user } = useMe();
  const { data } = useAdmin('/roles', {}, { enabled: can(user, 'roles.view') });
  return {
    ...MEMBER_ROLES,
    ...Object.fromEntries((data?.data.roles ?? []).map(({ key, name }) => [key, name])),
  };
}
export const roleName = (names, key) => names[key] ?? key.replace(/^custom_/, '').replace(/_/g, ' ');

export function UsersPage() {
  const { user } = useMe();
  const [values, set] = useListQuery(FILTERS);
  const users = useAdmin('/users', values);
  const roles = useRoleNames();
  const columns = [
    {
      label: 'Name',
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
    { label: 'Role', cell: (row) => roleName(roles, row.role) },
    { label: 'Status', cell: (row) => <StatusBadge status={row.status} words={USER_STATUS} /> },
    { label: 'Verified', cell: (row) => (row.isVerified ? 'Yes' : 'No') },
    { label: 'Posts', isNumber: true, cell: (row) => formatNumber(row.postCount) },
    { label: 'Joined', cell: (row) => formatDay(row.createdAt) },
    {
      label: 'Last active',
      cell: (row) =>
        row.isOnline ? 'Online now' : row.lastActiveAt ? timeAgo(row.lastActiveAt) : 'Not seen yet',
    },
  ];
  return (
    <>
      <AdminHead title="Users" about="Everyone with an account">
        {can(user, 'users.create') && <Button to="/admin/users/new">Add a user</Button>}
      </AdminHead>
      <FilterBar
        values={values}
        onChange={set}
        searchLabel="Search users"
        fields={[
          { name: 'role', label: 'Role', options: { '': 'Any role', ...roles } },
          {
            name: 'status',
            label: 'Status',
            options: { '': 'Any status', active: 'Active', suspended: 'Suspended' },
          },
          {
            name: 'verified',
            label: 'Verification',
            options: { '': 'Any', yes: 'Verified', no: 'Not verified' },
          },
          { name: 'joinedFrom', label: 'Joined from', type: 'date' },
          { name: 'joinedTo', label: 'Joined until', type: 'date' },
          {
            name: 'sort',
            label: 'Order',
            options: { '': 'Newest', oldest: 'Oldest', active: 'Last active' },
          },
        ]}
      />
      <Loaded query={users} title="The users">
        {(data, { meta }) =>
          data.length ? (
            <>
              <DataTable label="Users" columns={columns} rows={data} />
              <Pager meta={meta} onPage={(page) => set({ page })} />
            </>
          ) : (
            <StateCard icon="group" title="Nobody matches this" />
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
    'Account created successfully!',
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
      <AdminHead
        title="Add a user"
        about="They start as an ordinary member. A role can be given afterwards."
      />
      <Panel className="max-w-form">
        <Form onSubmit={onSubmit}>
          <Field label="Name" name="name" maxLength={60} autoComplete="off" error={errors.name} />
          <Field label="Email" name="email" type="email" autoComplete="off" error={errors.email} />
          <Field
            label="First password"
            name="password"
            type="password"
            autoComplete="new-password"
            hint="At least 8 characters. Ask them to change it."
            error={errors.password}
          />
          <LocalitySelect emptyLabel="Not set" error={errors.locality} />
          <FormError error={create.error} />
          <Button type="submit" size="lg" isBusy={create.isPending}>
            Create account
          </Button>
        </Form>
      </Panel>
    </>
  );
}
