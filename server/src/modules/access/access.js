import { AppError } from '../../utils/AppError.js';
import { recordAudit } from '../audit/audit.js';
import {
  ALL_PERMISSIONS,
  contentPermission,
  DEFAULT_ROLES,
  MEMBER_ROLES,
  moduleOf,
  SUPER_ADMIN,
} from './permissions.js';
import { Role } from './role.model.js';

const DEFAULTS = new Map(DEFAULT_ROLES.map((role) => [role.key, role]));

const toRole = (stored, builtIn) => ({
  key: stored?.key ?? builtIn.key,
  name: builtIn?.name ?? stored.name,
  description: stored?.description ?? builtIn?.description ?? '',
  permissions: [...(stored ?? builtIn).permissions],
  isBuiltIn: Boolean(builtIn),
});

/** Every role: the built-in ones, with any stored changes, then the custom ones. */
export async function listRoles() {
  const stored = await Role.find().sort({ name: 1 }).lean();
  const byKey = new Map(stored.map((role) => [role.key, role]));
  return [
    ...DEFAULT_ROLES.map((role) => toRole(role.key === SUPER_ADMIN ? null : byKey.get(role.key), role)),
    ...stored.filter(({ key }) => !DEFAULTS.has(key)).map((role) => toRole(role)),
  ];
}

/** One role, or null. Super Admin comes from the code alone, so nothing in the database can weaken or copy it. */
export async function findRole(key) {
  if (MEMBER_ROLES.includes(key)) return null;
  const builtIn = DEFAULTS.get(key);
  const stored = key === SUPER_ADMIN ? null : await Role.findOne({ key }).lean();
  return stored || builtIn ? toRole(stored, builtIn) : null;
}

/** Reads what this person may do from the database. Runs on every request, so a change counts at once. */
export async function loadAccess(user) {
  const role = await findRole(user.role);
  user.$locals.role = role;
  user.$locals.permissions = new Set(role?.permissions);
}

export const permissionsOf = (user) => user?.$locals?.permissions ?? new Set();
export const can = (user, permission) => permissionsOf(user).has(permission);
/** Has any admin access at all. */
export const isStaff = (user) => permissionsOf(user).size > 0;
export const isSuperAdmin = (user) => user?.role === SUPER_ADMIN;

/** May this person do `action` to a stored post, listing, place, event or promotion? */
export function canContent(user, action, kind, doc) {
  const module = moduleOf(kind, doc?.type);
  return Boolean(module) && can(user, contentPermission(module, action));
}

/** Refuses, and remembers that a member of staff tried. */
export async function deny(req, permission) {
  if (isStaff(req.user)) {
    await recordAudit(req.user, {
      action: 'access.denied',
      result: 'denied',
      note: `${req.method} ${req.baseUrl}${req.path}`.slice(0, 200),
      detail: permission && { permission },
    });
  }
  throw AppError.forbidden();
}

export async function requireStaff(req, _res, next) {
  if (!req.user) throw AppError.signedOut();
  if (!isStaff(req.user)) throw AppError.forbidden();
  next();
}

/** Middleware: every one of the named permissions is needed. */
export const requirePermission =
  (...needed) =>
  async (req, _res, next) => {
    if (!req.user) throw AppError.signedOut();
    const missing = needed.find((permission) => !can(req.user, permission));
    if (missing) await deny(req, missing);
    next();
  };

/** True when `user` holds every one of `permissions`: nobody can hand out or take away more than they have. */
export const holdsAll = (user, permissions) => permissions.every((permission) => can(user, permission));

export const isPermission = (value) => ALL_PERMISSIONS.includes(value);
