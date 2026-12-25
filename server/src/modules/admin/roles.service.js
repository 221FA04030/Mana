import { AppError } from '../../utils/AppError.js';
import { findRole, holdsAll, isSuperAdmin, listRoles } from '../access/access.js';
import { ALL_PERMISSIONS, MEMBER_ROLES, SUPER_ADMIN } from '../access/permissions.js';
import { Role } from '../access/role.model.js';
import { recordAudit } from '../audit/audit.js';
import { User } from '../users/user.model.js';

const DUPLICATE_KEY = 11000;

/** Doing anything in a group needs seeing it, so "view" comes with every other choice. In catalogue order. */
export function withView(permissions) {
  const chosen = new Set([...permissions, ...permissions.map((name) => `${name.split('.')[0]}.view`)]);
  return ALL_PERMISSIONS.filter((name) => chosen.has(name));
}

/** The roles that open the admin pages, then the ones that are only a badge. */
export async function listRolesWithCounts() {
  const [roles, rows] = await Promise.all([
    listRoles(),
    User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]),
  ]);
  const countOf = new Map(rows.map(({ _id, count }) => [_id, count]));
  const withCount = (role) => ({ ...role, userCount: countOf.get(role.key) ?? 0 });
  return { roles: roles.map(withCount), badges: MEMBER_ROLES.map((key) => withCount({ key })) };
}

/** Nobody can make, change or remove a role that allows more than they may do themselves. */
async function assertWithin(admin, permissions, action, name) {
  if (holdsAll(admin, permissions)) return;
  await recordAudit(admin, { action, result: 'denied', targetKind: 'role', targetName: name });
  throw AppError.forbidden('You cannot give a role more access than you have.');
}

const nameTaken = () => {
  const message = 'A role with this name already exists';
  return AppError.conflict(message, [{ field: 'name', message }]);
};

async function assertNameFree(name, key) {
  const same = name.toLowerCase();
  if ((await listRoles()).some((role) => role.key !== key && role.name.toLowerCase() === same))
    throw nameTaken();
}

export async function createRole({ name, description, permissions }, admin) {
  const wanted = withView(permissions);
  await assertWithin(admin, wanted, 'role.create', name);
  await assertNameFree(name);
  const slug = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 40);
  const key = `custom_${slug || Date.now().toString(36)}`;
  try {
    await Role.create({ key, name, description, permissions: wanted });
  } catch (err) {
    if (err.code === DUPLICATE_KEY) throw nameTaken();
    throw err;
  }
  await recordAudit(admin, {
    action: 'role.create',
    targetKind: 'role',
    targetName: name,
    detail: { key, permissions: wanted },
  });
  return findRole(key);
}

async function findChangeable(key, admin, action) {
  const role = await findRole(key);
  if (!role) throw AppError.notFound('This role is no longer here.');
  if (key === SUPER_ADMIN) throw AppError.forbidden('The Super Admin role cannot be changed.');
  if (key === admin.role) throw AppError.forbidden('You cannot change your own role.');
  // The built-in roles are how the platform is run, so only a Super Admin changes them.
  if (role.isBuiltIn && !isSuperAdmin(admin))
    throw AppError.forbidden('Only a Super Admin changes built-in roles.');
  await assertWithin(admin, role.permissions, action, role.name);
  return role;
}

export async function updateRole(key, { name, description, permissions }, admin) {
  const role = await findChangeable(key, admin, 'role.update');
  const wanted = withView(permissions);
  await assertWithin(admin, wanted, 'role.update', role.name);
  const title = role.isBuiltIn ? role.name : name;
  await assertNameFree(title, key);
  await Role.updateOne(
    { key },
    { $set: { name: title, description: description ?? '', permissions: wanted } },
    { upsert: true, runValidators: true },
  );
  await recordAudit(admin, {
    action: 'role.update',
    targetKind: 'role',
    targetName: title,
    detail: {
      key,
      added: wanted.filter((p) => !role.permissions.includes(p)),
      removed: role.permissions.filter((p) => !wanted.includes(p)),
    },
  });
  return findRole(key);
}

export async function deleteRole(key, admin) {
  const role = await findChangeable(key, admin, 'role.delete');
  if (role.isBuiltIn) throw AppError.conflict('Built-in roles cannot be deleted.');
  const holders = await User.countDocuments({ role: key });
  if (holders) {
    throw AppError.conflict(
      `${holders} ${holders === 1 ? 'person has' : 'people have'} this role. Give them another role first.`,
    );
  }
  await Role.deleteOne({ key });
  await recordAudit(admin, {
    action: 'role.delete',
    targetKind: 'role',
    targetName: role.name,
    detail: { key },
  });
}
