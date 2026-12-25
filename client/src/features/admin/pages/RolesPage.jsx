import { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Badge } from '../../../components/Badge.jsx';
import { Button, TextLink } from '../../../components/Button.jsx';
import { Field, FormError, TextArea } from '../../../components/Field.jsx';
import { Notice } from '../../../components/Notice.jsx';
import { RoleBadge } from '../../../components/RoleBadge.jsx';
import { StateCard } from '../../../components/StateCard.jsx';
import { can } from '../../../lib/access.js';
import { apiSend } from '../../../lib/api.js';
import { useMe } from '../../auth/useAuth.js';
import { AdminHead, ConfirmDialog, Loaded, Panel } from '../ui/parts.jsx';
import { useAdmin, useAdminAction } from '../useAdmin.jsx';
import { ACTION_NAMES, formatNumber } from '../words.js';
import { counted, fromServer, t } from '../../../i18n/t.js';

/** What the API will accept: not one's own role, not Super Admin, and nothing beyond one's own access. */
const mayChange = (user, role) =>
  can(user, 'roles.update') &&
  role.key !== 'super_admin' &&
  role.key !== user.role &&
  (user.role === 'super_admin' || (!role.isBuiltIn && role.permissions.every((name) => can(user, name))));

/** The roles that are only a badge beside a name, and how many people have each. */
function Badges({ badges }) {
  const { user } = useMe();
  const mayFind = can(user, 'users.view');
  return (
    <Panel
      title={t('admin.publicBadges')}
      about={t('admin.publicBadgesAbout')}
      action={
        mayFind && (
          <Button variant="quiet" to="/admin/users">
            {t('admin.findPeople')}
          </Button>
        )
      }
    >
      <ul className="flex flex-wrap gap-x-5 gap-y-2">
        {badges.map(({ key, userCount }) => {
          const people = counted(userCount, 'person', 'people', formatNumber(userCount));
          return (
            <li key={key} className="flex items-center gap-2 text-small">
              <RoleBadge person={{ role: key === 'owner' ? 'business_owner' : key }} />
              {mayFind ? <TextLink to={`/admin/users?role=${key}`}>{people}</TextLink> : people}
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

export function RolesPage() {
  const { user } = useMe();
  const query = useAdmin('/roles');
  return (
    <>
      <AdminHead title={t('admin.rolesAndPermissions')} about={t('admin.whatEachRoleMayDo')}>
        {can(user, 'roles.create') && <Button to="/admin/roles/new">{t('admin.newRole')}</Button>}
      </AdminHead>
      <Loaded query={query} title={t('admin.theRoles')}>
        {({ roles, badges = [], groups }) => {
          const total = Object.values(groups).reduce((sum, { actions }) => sum + actions.length, 0);
          return (
            <>
              <Badges badges={badges} />
              <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {roles.map((role) => (
                  <li key={role.key} className="min-w-0">
                    <Panel title={fromServer(role.name)} className="h-full">
                      <p className="text-body text-ink-muted">{fromServer(role.description)}</p>
                      <p className="flex flex-wrap gap-2">
                        <Badge>{role.isBuiltIn ? t('admin.builtIn') : t('admin.custom')}</Badge>
                        <Badge tone="green">
                          {t('admin.countOfTotalPermissions', { count: role.permissions.length, total })}
                        </Badge>
                        <Badge tone="blue">
                          {counted(role.userCount, 'person', 'people', formatNumber(role.userCount))}
                        </Badge>
                      </p>
                      <span className="mt-auto flex flex-wrap gap-2">
                        <Button
                          to={`/admin/roles/${role.key}`}
                          variant="quiet"
                          aria-label={t('admin.openName', { name: fromServer(role.name) })}
                        >
                          {mayChange(user, role) ? t('admin.edit') : t('common.view')}
                        </Button>
                        {can(user, 'users.view') && (
                          <Button
                            to={`/admin/users?role=${role.key}`}
                            variant="text"
                            aria-label={t('admin.peopleWithName', { name: fromServer(role.name) })}
                          >
                            {t('admin.whoHasIt')}
                          </Button>
                        )}
                      </span>
                    </Panel>
                  </li>
                ))}
              </ul>
            </>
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
    t('admin.roleDeletedSuccessfully'),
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
        title={role?.name ?? t('admin.newRole')}
        about={role ? undefined : t('admin.chooseANameAndWhat')}
      />
      {isLocked && (
        <Notice>
          {role.key === 'super_admin' ? t('admin.aSuperAdminMayDo') : t('admin.youCanLookAtThis')}
        </Notice>
      )}
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {!isLocked && (
          <Panel title={t('admin.aboutThisRole')}>
            <div className="flex max-w-form flex-col gap-3">
              <Field
                label={t('common.name')}
                name="name"
                maxLength={40}
                disabled={role?.isBuiltIn}
                hint={role?.isBuiltIn ? t('admin.builtInRolesKeepTheir') : undefined}
                defaultValue={role?.name}
                error={errors.name}
              />
              <TextArea
                label={t('common.descriptionOptional')}
                name="description"
                rows={3}
                maxLength={200}
                defaultValue={role?.description}
                error={errors.description}
              />
            </div>
          </Panel>
        )}
        <Panel title={t('admin.permissions')} about={t('admin.sizeChosen', { size: chosen.size })}>
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {Object.entries(groups).map(([group, { label, actions }]) => (
              <fieldset key={group} className="min-w-0 rounded-control border border-border px-3 pb-2">
                <legend className="px-1 text-body font-bold">{fromServer(label)}</legend>
                {actions.map((action) => {
                  const name = `${group}.${action}`;
                  return (
                    <label key={name} className="flex min-h-10 items-center gap-2.5 text-body">
                      <input
                        type="checkbox"
                        className="h-5 w-5 shrink-0 accent-brand-green"
                        aria-label={`${fromServer(label)}: ${ACTION_NAMES[action] ?? action}`}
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
              {role ? t('admin.saveRole') : t('admin.createRole')}
            </Button>
            <Button variant="quiet" size="lg" onClick={leave}>
              {t('common.cancel')}
            </Button>
            {role && !role.isBuiltIn && can(user, 'roles.delete') && (
              <Button variant="danger" size="lg" className="ml-auto" onClick={() => setDeleting(true)}>
                {t('admin.deleteRole')}
              </Button>
            )}
          </div>
        )}
      </form>
      {isDeleting && (
        <ConfirmDialog
          title={t('admin.deleteName', { name: fromServer(role.name) })}
          confirm={t('admin.deleteRole')}
          isDanger
          action={remove}
          onClose={() => setDeleting(false)}
          onConfirm={() => remove.mutate(undefined, { onSuccess: leave })}
        >
          <p>{t('admin.thisWorksOnlyWhenNobody')}</p>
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
    <Loaded query={query} title={t('admin.thisRole')}>
      {({ roles, groups }) => {
        const role = roles.find((one) => one.key === key);
        if (key && !role)
          return <StateCard isPage icon="shield_person" title={t('admin.thisRoleIsNoLonger')} />;
        return <RoleForm key={key ?? 'new'} role={role} groups={groups} />;
      }}
    </Loaded>
  );
}
