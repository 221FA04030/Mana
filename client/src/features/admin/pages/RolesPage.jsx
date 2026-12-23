import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button } from '../../../components/Button.jsx';
import { Field, FormError, TextArea } from '../../../components/Field.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { useMe } from '../../auth/useAuth.js';
import { AdminHead, ConfirmDialog, Loaded, Panel } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { formatNumber } from '../words.js';

const ACTION_NAMES = {
  view: 'View',
  create: 'Add',
  update: 'Edit',
  edit: 'Edit',
  delete: 'Delete',
  approve: 'Approve and hide',
  moderate: 'Hide and bring back',
  verify: 'Verify',
  suspend: 'Suspend',
  investigate: 'Investigate',
  resolve: 'Resolve',
  send: 'Send',
  export: 'Download',
  assign: 'Give to people',
};

/** What the API will accept: not one's own role, not Super Admin, and nothing beyond one's own access. */
const mayChange = (user, role) =>
  can(user, 'roles.update') &&
  role.key !== 'super_admin' &&
  role.key !== user.role &&
  (user.role === 'super_admin' || (!role.isBuiltIn && role.permissions.every((name) => can(user, name))));

export function RolesPage() {
  const { user } = useMe();
  const query = useAdmin('/roles');
  return (
    <>
      <AdminHead
        title="Roles & Permissions"
        about="What each role may do. Everyone else is an ordinary user."
      >
        {can(user, 'roles.create') && <Button to="/admin/roles/new">New role</Button>}
      </AdminHead>
      <Loaded query={query} title="The roles">
        {({ roles, groups }) => {
          const total = Object.values(groups).reduce((sum, { actions }) => sum + actions.length, 0);
          return (
            <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
              {roles.map((role) => (
                <li key={role.key} className="min-w-0">
                  <Panel title={role.name} className="h-full">
                    <p className="text-body text-ink-muted">{role.description}</p>
                    <p className="flex flex-wrap gap-2">
                      <Badge>{role.isBuiltIn ? 'Built in' : 'Custom'}</Badge>
                      <Badge tone="green">
                        {role.permissions.length} of {total} permissions
                      </Badge>
                      <Badge tone="blue">
                        {formatNumber(role.userCount)} {role.userCount === 1 ? 'person' : 'people'}
                      </Badge>
                    </p>
                    <span className="mt-auto flex flex-wrap gap-2">
                      <Button
                        to={`/admin/roles/${role.key}`}
                        variant="quiet"
                        aria-label={`Open ${role.name}`}
                      >
                        {mayChange(user, role) ? 'Edit' : 'View'}
                      </Button>
                      {can(user, 'users.view') && (
                        <Button
                          to={`/admin/users?role=${role.key}`}
                          variant="text"
                          aria-label={`People with ${role.name}`}
                        >
                          Who has it
                        </Button>
                      )}
                    </span>
                  </Panel>
                </li>
              ))}
            </ul>
          );
        }}
      </Loaded>
    </>
  );
}

function RoleForm({ role, groups }) {
  const { user } = useMe();
  const navigate = useNavigate();
  const [chosen, setChosen] = useState(() => new Set(role?.permissions));
  const [isDeleting, setDeleting] = useState(false);
  const isLocked = role ? !mayChange(user, role) : false;
  const save = useAdminAction((body) =>
    role ? apiSend('PUT', `/admin/roles/${role.key}`, body) : apiSend('POST', '/admin/roles', body),
  );
  const remove = useAdminAction(
    () => apiSend('DELETE', `/admin/roles/${role.key}`),
    'Role deleted successfully!',
  );
  const errors = save.error?.fields ?? {};
  const leave = () => navigate('/admin/roles');

  /** Doing anything in a group needs seeing it, so "view" comes and goes with the rest. */
  function toggle(group, action) {
    const name = `${group}.${action}`;
    const next = new Set(chosen);
    if (next.has(name)) {
      next.delete(name);
      if (action === 'view') for (const other of groups[group].actions) next.delete(`${group}.${other}`);
    } else {
      next.add(name);
      next.add(`${group}.view`);
    }
    setChosen(next);
  }
  function onSubmit(event) {
    event.preventDefault();
    const { name = role?.name, description } = Object.fromEntries(new FormData(event.currentTarget));
    save.mutate({ name, description, permissions: [...chosen] }, { onSuccess: leave });
  }

  return (
    <>
      <AdminHead
        title={role?.name ?? 'New role'}
        about={role ? undefined : 'Choose a name and what it may do.'}
      />
      {isLocked && (
        <Notice>
          {role.key === 'super_admin'
            ? 'A Super Admin may do everything. This role cannot be changed.'
            : 'You can look at this role but not change it.'}
        </Notice>
      )}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {!isLocked && (
          <Panel title="About this role">
            <div className="flex max-w-form flex-col gap-3">
              <Field
                label="Name"
                name="name"
                maxLength={40}
                disabled={role?.isBuiltIn}
                hint={role?.isBuiltIn ? 'Built-in roles keep their name.' : undefined}
                defaultValue={role?.name}
                error={errors.name}
              />
              <TextArea
                label="Description (optional)"
                name="description"
                rows={3}
                maxLength={200}
                defaultValue={role?.description}
                error={errors.description}
              />
            </div>
          </Panel>
        )}
        <Panel title="Permissions" about={`${chosen.size} chosen`}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(groups).map(([group, { label, actions }]) => (
              <fieldset key={group} className="min-w-0 rounded-control border border-border px-3 pb-2">
                <legend className="px-1 text-body font-bold">{label}</legend>
                {actions.map((action) => {
                  const name = `${group}.${action}`;
                  return (
                    <label key={name} className="flex min-h-10 items-center gap-2.5 text-body">
                      <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0 accent-brand-green"
                        aria-label={`${label}: ${ACTION_NAMES[action] ?? action}`}
                        checked={chosen.has(name)}
                        disabled={isLocked || !can(user, name)}
                        onChange={() => toggle(group, action)}
                      />
                      {ACTION_NAMES[action] ?? action}
                    </label>
                  );
                })}
              </fieldset>
            ))}
          </div>
          {errors.permissions && <Notice tone="error">{errors.permissions}</Notice>}
        </Panel>
        <FormError error={save.error} />
        {!isLocked && (
          <div className="flex flex-wrap gap-2">
            <Button type="submit" size="lg" isBusy={save.isPending}>
              {role ? 'Save role' : 'Create role'}
            </Button>
            <Button variant="quiet" size="lg" onClick={leave}>
              Cancel
            </Button>
            {role && !role.isBuiltIn && can(user, 'roles.delete') && (
              <Button variant="danger" size="lg" className="ml-auto" onClick={() => setDeleting(true)}>
                Delete role
              </Button>
            )}
          </div>
        )}
      </form>
      {isDeleting && (
        <ConfirmDialog
          title={`Delete ${role.name}?`}
          confirm="Delete role"
          isDanger
          action={remove}
          onClose={() => setDeleting(false)}
          onConfirm={() => remove.mutate(undefined, { onSuccess: leave })}
        >
          <p>This works only when nobody has the role any more.</p>
        </ConfirmDialog>
      )}
    </>
  );
}

/** One role: /admin/roles/new or /admin/roles/:key. */
export function RolePage() {
  const { key } = useParams();
  const query = useAdmin('/roles');
  return (
    <Loaded query={query} title="This role">
      {({ roles, groups }) => {
        const role = roles.find((one) => one.key === key);
        if (key && !role)
          return <StateCard isPage icon="shield_person" title="This role is no longer here" />;
        return <RoleForm key={key ?? 'new'} role={role} groups={groups} />;
      }}
    </Loaded>
  );
}
