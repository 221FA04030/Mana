import { Router } from 'express';
import { z } from 'zod';
import { check, objectId, validBody, validIds, validParams, validQuery } from '../../middleware/validate.js';
import { AppError } from '../../utils/AppError.js';
import {
  locality,
  localityFilter,
  optionalText,
  photoList,
  requiredText,
  searchFilter,
  webAddress,
} from '../../utils/inputs.js';
import { getPage, pageField } from '../../utils/pages.js';
import { wordFilter } from '../../utils/search.js';
import { MAX_PRIORITY } from '../hero/hero.fields.js';
import { dayEnds, dayStarts } from '../../utils/tenaliTime.js';
import { can, deny, isPermission, isSuperAdmin, requirePermission, requireStaff } from '../access/access.js';
import { contentPermission, MODULE_NAMES, MODULES, PERMISSION_GROUPS } from '../access/permissions.js';
import { ANNOUNCEMENT_TYPES, PRIORITIES } from '../announcements/announcement.model.js';
import {
  archiveAnnouncement,
  countAudience,
  createAnnouncement,
  deleteDraft,
  getAnnouncement,
  listAnnouncements,
  MOST_PER_DAY,
  sendAnnouncement,
  updateAnnouncement,
  withdrawAnnouncement,
} from '../announcements/announcements.service.js';
import { recordAudit } from '../audit/audit.js';
import { AuditLog } from '../audit/audit.model.js';
import { requireRecent } from '../auth/sessions.js';
import { getRentalStats } from '../listings/rentals.service.js';
import {
  addNote,
  CASE_STATUS,
  countCases,
  getCase,
  listCases,
  settleCase,
} from '../reports/cases.service.js';
import { TARGET_KINDS } from '../reports/targets.js';
import { deleteComment, listAllComments } from '../posts/posts.service.js';
import { readSettings } from '../settings/settings.js';
import { PROTECTED_SETTINGS, Setting } from '../settings/settings.model.js';
import { createSight, deleteSight, listSights, updateSight } from '../sights/sights.service.js';
import { approvableBy, listApprovals } from './approvals.service.js';
import * as content from './content.service.js';
import { csvLine, startCsv } from './csv.js';
import { countByStatus, getOverview, getRankings, getSeries } from './metrics.service.js';
import { periodFields, toPeriod } from './period.js';
import * as roles from './roles.service.js';
import * as users from './users.service.js';

const note = (max, message) => requiredText(max, message, 3);
const id = (req) => req.valid.params.id;
const done = (res) => res.status(204).end();

const periodQuery = z.object(periodFields);

const usersQuery = z.object({
  ...pageField,
  q: searchFilter,
  role: z.string().max(60).optional(),
  status: z.enum(['active', 'suspended']).optional(),
  verified: z.enum(['yes', 'no']).optional(),
  joinedFrom: z.iso.date().transform(dayStarts).optional(),
  joinedTo: z.iso.date().transform(dayEnds).optional(),
  sort: z.enum(['newest', 'oldest', 'active']).default('newest'),
});
const personName = requiredText(60, 'Enter their name', 2);
const newUser = z.strictObject({
  name: personName,
  email: z.string('Enter their email').trim().toLowerCase().max(254).pipe(z.email('Enter a valid email')),
  password: z
    .string('Choose a password')
    .min(8, 'Use at least 8 characters')
    .max(128, 'Use at most 128 characters'),
  locality: optionalText(60),
});
const userChanges = z.strictObject({
  name: personName,
  locality: z.string().trim().max(60).nullable().optional(),
});

const roleBody = z.strictObject({
  name: requiredText(40, 'Give the role a name', 2),
  description: optionalText(200),
  permissions: z
    .array(z.string().refine(isPermission, 'Not a permission'))
    .min(1, 'Choose at least one permission')
    .max(200),
});
const roleKey = validParams(z.object({ key: z.string().max(60) }));

const contentQuery = z.object({
  ...pageField,
  q: searchFilter,
  status: z.enum(['live', 'approved', 'pending', 'rejected', 'hidden', 'ended', 'reported']).optional(),
  locality: localityFilter,
  owner: objectId.optional(),
  sort: z.enum(['newest', 'oldest', 'updated']).default('newest'),
});
/** Bikes and cars are two modules with permissions of their own, and one page. */
const RENTALS = ['bikes', 'cars'];
const rentalsQuery = contentQuery.extend({ module: z.enum(RENTALS).optional() });
const promotionsQuery = contentQuery.extend({ tab: z.enum(content.PROMOTION_TAB_NAMES).default('all') });
const carouselDay = (read) => z.iso.date('Choose a day').transform(read).nullable();
const carouselBody = z
  .strictObject({
    isFeatured: z.boolean(),
    carouselPriority: z
      .number('Enter a number')
      .int('Use a whole number')
      .min(0, 'At least 0')
      .max(MAX_PRIORITY, `At most ${MAX_PRIORITY}`),
    carouselFrom: carouselDay(dayStarts),
    carouselUntil: carouselDay(dayEnds),
  })
  .refine(({ carouselFrom: from, carouselUntil: until }) => !from || !until || until > from, {
    path: ['carouselUntil'],
    message: 'The last day must not be before the first',
  });
const item = z.record(z.string(), z.unknown());
const stepBody = z
  .strictObject({
    step: z.enum(['approve', 'reject', 'hide', 'restore', 'close', 'reopen', 'available', 'unavailable']),
    note: optionalText(300),
    version: z.iso.datetime().optional(),
  })
  .refine(({ step, note: why }) => !['reject', 'hide'].includes(step) || why, {
    path: ['note'],
    message: 'Tell the owner why',
  })
  .refine(({ step, version }) => step !== 'approve' || version, {
    path: ['version'],
    message: 'Say what you saw',
  });

const caseTarget = validParams(z.object({ kind: z.enum(TARGET_KINDS), id: objectId }));

const audience = z
  .discriminatedUnion('kind', [
    z.strictObject({ kind: z.literal('everyone') }),
    z.strictObject({ kind: z.literal('role'), role: requiredText(60, 'Choose a role') }),
    z.strictObject({ kind: z.literal('locality'), locality }),
    z.strictObject({
      kind: z.literal('people'),
      userIds: z.array(objectId).min(1, 'Choose at least one person').max(100, 'Choose at most 100 people'),
    }),
  ])
  .describe('who gets it');
/** Where an announcement's button leads: a page of this site, or anywhere else over https. */
const destination = z.union(
  [
    z
      .string()
      .trim()
      .max(500)
      .regex(/^\/(?![/\\])\S*$/),
    webAddress,
  ],
  'Enter a page here, like /events, or an address that starts with https://',
);
const announcementBody = z
  .strictObject({
    title: requiredText(80, 'Give it a title', 3),
    body: requiredText(2000, 'Write the message', 3),
    type: z.enum(ANNOUNCEMENT_TYPES, 'Choose what kind it is').default('general'),
    priority: z.enum(PRIORITIES, 'Choose how important it is').default('normal'),
    photoIds: photoList(1),
    actionText: optionalText(30),
    actionUrl: destination,
    audience,
  })
  .superRefine(({ actionText, actionUrl }, ctx) => {
    if (actionText && !actionUrl)
      ctx.addIssue({ code: 'custom', path: ['actionUrl'], message: 'Say where the button leads' });
    if (actionUrl && !actionText)
      ctx.addIssue({ code: 'custom', path: ['actionText'], message: 'Say what the button says' });
  });
const announcementsQuery = z.object({ ...pageField, view: z.enum(['archived']).optional() });

const sightFields = {
  name: requiredText(80, 'Enter the place name', 2),
  photoId: z.string('Add a photo of the place').min(1, 'Add a photo of the place').max(200),
};
const newSight = z.strictObject({ ...sightFields, isActive: z.boolean().default(true) });
const sightChanges = z
  .strictObject({ ...sightFields, isActive: z.boolean() })
  .partial()
  .refine((changes) => Object.keys(changes).length, 'Nothing was changed.');

const settingsBody = z
  .strictObject({
    features: z.partialRecord(z.enum(MODULE_NAMES), z.boolean()),
    uploads: z.boolean(),
    announcements: z.boolean(),
    reviewListings: z.boolean(),
    registration: z.boolean(),
    maintenance: z.boolean(),
    maintenanceMessage: z.string().trim().max(200, 'Use at most 200 characters'),
    confirmMinutes: z.number().int().min(5, 'At least 5 minutes').max(120, 'At most 120 minutes'),
  })
  .partial();

const auditQuery = z.object({
  ...pageField,
  q: searchFilter,
  group: z
    .string()
    .regex(/^[a-z]{2,20}$/)
    .optional(),
  result: z.enum(['success', 'denied', 'failed']).optional(),
  from: z.iso.date().transform(dayStarts).optional(),
  to: z.iso.date().transform(dayEnds).optional(),
});
const auditFilter = ({ q, group, result, from, to }) => ({
  ...wordFilter(q, ['actorName', 'targetName', 'action', 'note']),
  ...(group && !q && { action: { $regex: `^${group}\\.` } }),
  ...(group && q && { $expr: { $eq: [{ $first: { $split: ['$action', '.'] } }, group] } }),
  ...(result && { result }),
  ...((from || to) && { at: { ...(from && { $gte: from }), ...(to && { $lte: to }) } }),
});
const toAuditRow = (row) => ({
  id: String(row._id),
  at: row.at,
  actor: { id: String(row.actorId), name: row.actorName, role: row.actorRole },
  action: row.action,
  result: row.result,
  targetKind: row.targetKind ?? null,
  targetId: row.targetId ? String(row.targetId) : null,
  targetName: row.targetName ?? null,
  targetUserId: row.targetUserId ? String(row.targetUserId) : null,
  note: row.note ?? null,
  detail: row.detail ?? null,
});
const MOST_EXPORTED = 20_000;

/** The administrators' API. Every route names the permission it needs, read from the database on each request. */
export function adminRoutes({ config, limits, settings }) {
  const router = Router();
  const need = requirePermission;
  const withId = validIds('id');
  /** Roles, access, people and settings: fewer tries, and only shortly after proving who is at the keyboard. */
  const sensitive = [limits.sensitive, requireRecent];

  router.use(requireStaff);
  router.use((req, res, next) => (req.method === 'GET' ? next() : limits.admin(req, res, next)));
  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  /* What waits for this person: the numbers in the menu and on the bell. */
  router.get('/summary', async (req, res) => {
    const mine = approvableBy(req.user);
    const [waiting, cases] = await Promise.all([
      mine.length ? countByStatus(mine) : null,
      can(req.user, 'reports.view') ? countCases() : null,
    ]);
    res.json({
      data: {
        waiting: waiting?.pending ?? null,
        reports: cases?.new ?? null,
        reviewing: cases?.reviewing ?? null,
      },
    });
  });

  router.get(
    '/search',
    validQuery(z.object({ q: requiredText(80, 'Type something to search for', 2) })),
    async (req, res) => {
      const query = { page: 1, q: req.valid.query.q, sort: 'newest' };
      const modules = MODULE_NAMES.filter((name) => can(req.user, `${name}.view`));
      const [people, ...lists] = await Promise.all([
        can(req.user, 'users.view') ? users.listUsers(query, config) : { data: [] },
        ...modules.map((name) => content.listContent(name, query, config)),
      ]);
      const data = [
        ...people.data
          .slice(0, 5)
          .map(({ id: key, name, email }) => ({ module: 'users', id: key, name, about: email })),
        ...lists.flatMap(({ data: found }, i) =>
          found.slice(0, 4).map((row) => ({
            module: modules[i],
            id: row.id,
            name: row.name.slice(0, 80),
            about: row.locality,
            status: row.status,
          })),
        ),
      ];
      res.json({ data });
    },
  );

  /* Numbers */
  router.get('/overview', validQuery(periodQuery), async (req, res) => {
    const period = toPeriod(req.valid.query);
    const { first, last, days } = period;
    res.json({ data: { ...(await getOverview(req.user, period)), first, last, days } });
  });
  router.get('/analytics', need('analytics.view'), validQuery(periodQuery), async (req, res) => {
    const period = toPeriod(req.valid.query);
    const [series, rankings] = await Promise.all([getSeries(period), getRankings(req.user, period)]);
    res.json({ data: { ...series, rankings, first: period.first, last: period.last } });
  });
  router.get(
    '/analytics/export',
    need('analytics.export'),
    limits.exports,
    validQuery(periodQuery),
    async (req, res) => {
      const period = toPeriod(req.valid.query);
      const { labels, series } = await getSeries(period);
      const names = Object.keys(series);
      await recordAudit(req.user, { action: 'analytics.export', note: `${period.first} to ${period.last}` });
      startCsv(res, `mana-tenali-analytics-${period.first}-to-${period.last}`, ['day', ...names]);
      labels.forEach((label, i) => res.write(csvLine([label, ...names.map((name) => series[name][i])])));
      res.end();
    },
  );

  /* People */
  router.get('/users', need('users.view'), validQuery(usersQuery), async (req, res) => {
    res.json(await users.listUsers(req.valid.query, config));
  });
  router.post('/users', need('users.create'), sensitive, validBody(newUser), async (req, res) => {
    res.status(201).json({ data: await users.createUser(req.valid.body, req.user, config) });
  });
  router.get('/users/:id', need('users.view'), withId, async (req, res) => {
    res.json({ data: await users.getUser(id(req), req.user, config) });
  });
  router.get('/users/:id/history', need('users.view'), withId, async (req, res) => {
    res.json({ data: await users.getUserHistory(id(req)) });
  });
  router.get('/users/:id/role-history', need('users.view'), withId, async (req, res) => {
    res.json({ data: await users.getRoleHistory(id(req)) });
  });
  router.patch('/users/:id', need('users.update'), withId, validBody(userChanges), async (req, res) => {
    await users.updateUser(id(req), req.valid.body, req.user);
    done(res);
  });
  router.put(
    '/users/:id/verified',
    need('users.verify'),
    withId,
    validBody(z.strictObject({ isVerified: z.boolean() })),
    async (req, res) => {
      await users.setVerified(id(req), req.valid.body.isVerified, req.user);
      done(res);
    },
  );
  router.put(
    '/users/:id/role',
    need('roles.assign'),
    sensitive,
    withId,
    validBody(
      z.strictObject({
        role: z.string('Choose a role').min(1, 'Choose a role').max(60),
        note: optionalText(300),
      }),
    ),
    async (req, res) => {
      await users.assignRole(id(req), req.valid.body.role, req.valid.body.note, req.user);
      done(res);
    },
  );
  router.post(
    '/users/:id/suspend',
    need('users.suspend'),
    sensitive,
    withId,
    validBody(z.strictObject({ reason: note(300, 'Say why') })),
    async (req, res) => {
      await users.suspendUser(id(req), req.valid.body.reason, req.user);
      done(res);
    },
  );
  router.post('/users/:id/reactivate', need('users.suspend'), withId, async (req, res) => {
    await users.reactivateUser(id(req), req.user);
    done(res);
  });
  router.post('/users/:id/sign-out', need('users.suspend'), withId, async (req, res) => {
    await users.signOutUser(id(req), req.user);
    done(res);
  });
  router.delete(
    '/users/:id',
    need('users.delete'),
    sensitive,
    withId,
    validBody(
      z.strictObject({
        email: z.string('Type their email').trim().toLowerCase().max(254),
        note: note(300, 'Say why'),
      }),
    ),
    async (req, res) => {
      await users.deleteUser(id(req), req.valid.body, req.user, config);
      done(res);
    },
  );

  /* Roles */
  router.get('/roles', need('roles.view'), async (_req, res) => {
    res.json({ data: { ...(await roles.listRolesWithCounts()), groups: PERMISSION_GROUPS } });
  });
  router.post('/roles', need('roles.create'), sensitive, validBody(roleBody), async (req, res) => {
    res.status(201).json({ data: await roles.createRole(req.valid.body, req.user) });
  });
  router.put(
    '/roles/:key',
    need('roles.update'),
    sensitive,
    roleKey,
    validBody(roleBody),
    async (req, res) => {
      res.json({ data: await roles.updateRole(req.valid.params.key, req.valid.body, req.user) });
    },
  );
  router.delete('/roles/:key', need('roles.delete'), sensitive, roleKey, async (req, res) => {
    await roles.deleteRole(req.valid.params.key, req.user);
    done(res);
  });

  /* What people publish, one module at a time */
  const moduleParams = z.object({ module: z.enum(MODULE_NAMES) });
  const withModule = validParams(moduleParams);
  const withItem = validParams(moduleParams.extend({ id: objectId }));
  const needContent = (action) => async (req, _res, next) => {
    const permission = contentPermission(req.valid.params.module, action);
    if (!can(req.user, permission)) await deny(req, permission);
    next();
  };
  const at = (req) => [req.valid.params.module, req.valid.params.id];

  router.get('/rentals', validQuery(rentalsQuery), async (req, res) => {
    const { module, ...query } = req.valid.query;
    const mine = RENTALS.filter((name) => can(req.user, contentPermission(name, 'view')));
    if (!mine.length || (module && !mine.includes(module)))
      await deny(req, contentPermission(module ?? RENTALS[0], 'view'));
    const [{ data, meta }, stats] = await Promise.all([
      content.listContent(module ?? mine, query, config),
      getRentalStats(mine.map((name) => MODULES[name].type)),
    ]);
    res.json({ data, meta: { ...meta, stats } });
  });
  router.get(
    '/content/:module',
    withModule,
    needContent('view'),
    validQuery(contentQuery),
    async (req, res) => {
      res.json(await content.listContent(req.valid.params.module, req.valid.query, config));
    },
  );
  router.post(
    '/content/:module',
    withModule,
    needContent('create'),
    validBody(z.strictObject({ ownerId: objectId.optional(), item })),
    async (req, res) => {
      const data = await content.createContent(
        req.valid.params.module,
        req.valid.body,
        req.user,
        req.settings,
      );
      res.status(201).json({ data });
    },
  );
  router.get('/content/:module/:id', withItem, needContent('view'), async (req, res) => {
    res.json({ data: await content.getContent(...at(req), req.user, config) });
  });
  router.put(
    '/content/:module/:id',
    withItem,
    needContent('update'),
    validBody(z.strictObject({ version: z.iso.datetime(), item })),
    async (req, res) => {
      await content.updateContent(...at(req), req.valid.body, req.user, config);
      done(res);
    },
  );
  router.post('/content/:module/:id/status', withItem, validBody(stepBody), async (req, res) => {
    // Marking something sold is an edit; approving, sending back, hiding and bringing back are decisions.
    const isEdit = ['close', 'reopen', 'available', 'unavailable'].includes(req.valid.body.step);
    const permission = contentPermission(req.valid.params.module, isEdit ? 'update' : 'approve');
    if (!can(req.user, permission)) await deny(req, permission);
    await content.changeStatus(...at(req), req.valid.body, req.user);
    done(res);
  });
  router.put(
    '/content/:module/:id/carousel',
    withItem,
    needContent('approve'),
    validBody(carouselBody),
    async (req, res) => {
      await content.setCarousel(...at(req), req.valid.body, req.user);
      done(res);
    },
  );
  router.get(
    '/promotions',
    async (req, _res, next) => {
      if (!can(req.user, 'events.view') && !can(req.user, 'offers.view')) await deny(req, 'events.view');
      next();
    },
    validQuery(promotionsQuery),
    async (req, res) => {
      res.json(await content.listPromotions(req.valid.query, req.user, config));
    },
  );
  router.delete('/content/:module/:id', withItem, needContent('delete'), async (req, res) => {
    await content.deleteContent(...at(req), req.user, config);
    done(res);
  });

  router.get(
    '/comments',
    need('community.view'),
    validQuery(z.object({ ...pageField, q: searchFilter, post: objectId.optional() })),
    async (req, res) => {
      res.json(await listAllComments(req.valid.query, config));
    },
  );
  router.delete(
    '/comments/:postId/:id',
    need('community.delete'),
    validIds('postId', 'id'),
    async (req, res) => {
      await deleteComment(req.valid.params.postId, id(req), req.user);
      done(res);
    },
  );

  /* Approvals */
  router.get(
    '/approvals',
    validQuery(
      z.object({
        ...pageField,
        status: z.enum(['pending', 'approved', 'rejected']).default('pending'),
        module: z.enum(MODULE_NAMES).optional(),
      }),
    ),
    async (req, res) => {
      res.json(await listApprovals(req.valid.query, req.user, config));
    },
  );
  const noteBody = validBody(z.strictObject({ text: requiredText(1000, 'Write a note') }));
  router.post('/content/:module/:id/notes', withItem, needContent('approve'), noteBody, async (req, res) => {
    const [module, target] = at(req);
    await content.assertExists(module, target);
    res.status(201).json({ data: await addNote(target, req.valid.body.text, req.user) });
  });

  /* Reports */
  router.get(
    '/reports',
    need('reports.view'),
    validQuery(
      z.object({
        ...pageField,
        status: z.enum(Object.keys(CASE_STATUS)).default('new'),
        kind: z.enum(TARGET_KINDS).optional(),
      }),
    ),
    async (req, res) => {
      const [list, counts] = await Promise.all([listCases(req.valid.query, config), countCases()]);
      res.json({ ...list, meta: { ...list.meta, counts } });
    },
  );
  router.get('/reports/:kind/:id', need('reports.view'), caseTarget, async (req, res) => {
    res.json({ data: await getCase(req.valid.params, req.user, config) });
  });
  router.post(
    '/reports/:kind/:id/status',
    need('reports.view'),
    caseTarget,
    validBody(
      z.strictObject({ status: z.enum(['reviewing', 'resolved', 'rejected']), note: optionalText(300) }),
    ),
    async (req, res) => {
      const permission = req.valid.body.status === 'reviewing' ? 'reports.investigate' : 'reports.resolve';
      if (!can(req.user, permission)) await deny(req, permission);
      await settleCase(req.valid.params, req.valid.body, req.user);
      done(res);
    },
  );
  router.post(
    '/reports/:kind/:id/notes',
    need('reports.investigate'),
    caseTarget,
    noteBody,
    async (req, res) => {
      await getCase(req.valid.params, req.user, config); // 404 when there is no such case
      res.status(201).json({ data: await addNote(id(req), req.valid.body.text, req.user) });
    },
  );

  /* Announcements */
  router.get(
    '/announcements',
    need('announcements.view'),
    validQuery(announcementsQuery),
    async (req, res) => {
      const list = await listAnnouncements(req.valid.query, config);
      res.json({
        ...list,
        meta: { ...list.meta, mostPerDay: MOST_PER_DAY, hasPush: Boolean(config.firebase) },
      });
    },
  );
  router.post(
    '/announcements/reach',
    need('announcements.send'),
    validBody(z.strictObject({ audience })),
    async (req, res) => {
      res.json({ data: { count: await countAudience(req.valid.body.audience, req.user) } });
    },
  );
  router.post('/announcements', need('announcements.send'), validBody(announcementBody), async (req, res) => {
    res.status(201).json({ data: await createAnnouncement(req.valid.body, req.user, config) });
  });
  router.get('/announcements/:id', need('announcements.view'), withId, async (req, res) => {
    res.json({ data: await getAnnouncement(id(req), config), meta: { hasPush: Boolean(config.firebase) } });
  });
  router.put(
    '/announcements/:id',
    need('announcements.send'),
    withId,
    validBody(announcementBody),
    async (req, res) => {
      res.json({ data: await updateAnnouncement(id(req), req.valid.body, req.user, config) });
    },
  );
  router.post(
    '/announcements/:id/send',
    need('announcements.send'),
    limits.broadcast,
    requireRecent,
    withId,
    async (req, res) => {
      res.status(202).json({ data: await sendAnnouncement(id(req), req.user, req.settings, config) });
    },
  );
  router.post('/announcements/:id/withdraw', need('announcements.send'), withId, async (req, res) => {
    res.json({ data: await withdrawAnnouncement(id(req), req.user, config) });
  });
  router.post(
    '/announcements/:id/archive',
    need('announcements.send'),
    withId,
    validBody(z.strictObject({ isArchived: z.boolean() })),
    async (req, res) => {
      const { isArchived } = req.valid.body;
      res.json({ data: await archiveAnnouncement(id(req), isArchived, req.user, config) });
    },
  );
  router.delete('/announcements/:id', need('announcements.send'), withId, async (req, res) => {
    await deleteDraft(id(req), req.user, config);
    done(res);
  });

  /* The photographs of Tenali that Home shows when there is nothing to promote. Its pages call them "Places". */
  router.get('/sights', need('sights.view'), validQuery(z.object(pageField)), async (req, res) => {
    res.json(await listSights(req.valid.query, config));
  });
  router.post('/sights', need('sights.create'), validBody(newSight), async (req, res) => {
    res.status(201).json({ data: await createSight(req.valid.body, req.user, config) });
  });
  router.patch('/sights/:id', need('sights.update'), withId, validBody(sightChanges), async (req, res) => {
    res.json({ data: await updateSight(id(req), req.valid.body, req.user, config) });
  });
  router.delete('/sights/:id', need('sights.delete'), withId, async (req, res) => {
    await deleteSight(id(req), req.user, config);
    done(res);
  });

  /* The audit log can be read and downloaded. Nothing here, or anywhere, changes it. */
  router.get('/audit', need('audit.view'), validQuery(auditQuery), async (req, res) => {
    const { page: number, ...query } = req.valid.query;
    const { docs, meta } = await getPage(AuditLog.find(auditFilter(query)).sort({ at: -1, _id: -1 }), number);
    res.json({ data: docs.map(toAuditRow), meta });
  });
  router.get(
    '/audit/export',
    need('audit.export'),
    limits.exports,
    validQuery(auditQuery),
    async (req, res) => {
      await recordAudit(req.user, { action: 'audit.export' });
      startCsv(res, 'mana-tenali-audit-log', [
        'time',
        'admin id',
        'admin',
        'role',
        'action',
        'result',
        'target kind',
        'target id',
        'target',
        'target user',
        'note',
      ]);
      const rows = AuditLog.find(auditFilter(req.valid.query))
        .sort({ at: -1 })
        .limit(MOST_EXPORTED)
        .lean()
        .cursor();
      for await (const row of rows) {
        res.write(
          csvLine([
            row.at,
            row.actorId,
            row.actorName,
            row.actorRole,
            row.action,
            row.result,
            row.targetKind,
            row.targetId,
            row.targetName,
            row.targetUserId,
            row.note,
          ]),
        );
      }
      res.end();
    },
  );

  /* Settings */
  const toSettings = ({ updatedAt, ...stored }, user) => ({
    values: Object.fromEntries(Object.keys(settingsBody.shape).map((name) => [name, stored[name] ?? null])),
    protected: PROTECTED_SETTINGS,
    mayUpdate: can(user, 'settings.update'),
    mayUpdateProtected: isSuperAdmin(user),
    updatedAt: updatedAt ?? null,
  });
  router.get('/settings', need('settings.view'), async (req, res) => {
    res.json({ data: toSettings(await readSettings(), req.user) });
  });
  router.patch('/settings', need('settings.update'), sensitive, async (req, res) => {
    const changes = check(settingsBody, req.body);
    if (!isSuperAdmin(req.user) && PROTECTED_SETTINGS.some((name) => name in changes))
      await deny(req, 'settings.protected');
    const { features, ...rest } = changes;
    const set = { ...rest };
    for (const [name, isOn] of Object.entries(features ?? {})) set[`features.${name}`] = isOn;
    if (!Object.keys(set).length) throw AppError.invalid('Nothing was changed.');
    await Setting.updateOne({ _id: 'platform' }, { $set: set }, { upsert: true, runValidators: true });
    settings.forget();
    await recordAudit(req.user, {
      action: 'settings.update',
      targetKind: 'settings',
      detail: Object.fromEntries(
        Object.entries(set).map(([name, value]) => [name.replace('.', ': '), value]),
      ),
    });
    res.json({ data: toSettings(await readSettings(), req.user) });
  });

  return router;
}
