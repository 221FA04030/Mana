import { describe, expect, it } from 'vitest';
import { browser, memberAs, RAVI, signUp, useDatabase } from '../../../test/helpers.js';
import { ALL_PERMISSIONS, contentPermission, DEFAULT_ROLES, MODULE_NAMES } from '../access/permissions.js';
import { Role } from '../access/role.model.js';
import { AuditLog } from '../audit/audit.model.js';
import { Session } from '../auth/session.model.js';
import { Listing } from '../listings/listing.model.js';
import { Post } from '../posts/post.model.js';
import { User } from '../users/user.model.js';

useDatabase();
const API = '/api/v1/admin';
const as = (role, name = `Staff ${role}`) => memberAs({ role, name });
const roleOf = async (id) => (await User.findById(id).lean()).role;
const setRole = (who, id, role) => who.client.put(`${API}/users/${id}/role`).send({ role });

/** Every read page of the admin, with the permission it needs. */
const PAGES = {
  '/users': 'users.view',
  '/roles': 'roles.view',
  '/analytics': 'analytics.view',
  '/analytics/export': 'analytics.export',
  '/reports': 'reports.view',
  '/announcements': 'announcements.view',
  '/audit': 'audit.view',
  '/audit/export': 'audit.export',
  '/settings': 'settings.view',
  '/comments': 'community.view',
  '/sights': 'sights.view',
  ...Object.fromEntries(MODULE_NAMES.map((name) => [`/content/${name}`, contentPermission(name, 'view')])),
};

describe('who gets in', () => {
  it('refuses visitors and ordinary members everywhere', async () => {
    const visitor = browser();
    const { client, id } = await memberAs({});
    const owner = await as('owner');
    for (const path of [...Object.keys(PAGES), '/overview', '/summary', '/approvals', `/users/${id}`]) {
      await visitor.get(API + path).expect(401);
      await client.get(API + path).expect(403);
      await owner.client.get(API + path).expect(403);
    }
    await client.put(`${API}/users/${id}/role`).send({ role: 'super_admin' }).expect(403);
    await client.patch(`${API}/settings`).send({ uploads: false }).expect(403);
    await client.post(`${API}/roles`).send({ name: 'Me', permissions: ALL_PERMISSIONS }).expect(403);
    expect(await roleOf(id)).toBe('user');
  });

  it.each(DEFAULT_ROLES.map(({ key, permissions }) => [key, permissions]))(
    'gives %s exactly its own pages',
    async (key, permissions) => {
      const { client } = await as(key);
      for (const [path, permission] of Object.entries(PAGES)) {
        const { status } = await client.get(API + path);
        expect([path, status]).toEqual([path, permissions.includes(permission) ? 200 : 403]);
      }
    },
  );

  it('tells the person what they may do, and never by asking the browser', async () => {
    const { client } = await as('analyst');
    const { body } = await client.get('/api/v1/auth/me');
    expect(body.data).toMatchObject({
      roleName: 'Analyst',
      permissions: ['analytics.view', 'analytics.export'],
    });
    await client.patch('/api/v1/users/me').send({ permissions: ALL_PERMISSIONS }).expect(400);
    await client.patch('/api/v1/users/me').send({ role: 'super_admin' }).expect(400);
    await client.patch('/api/v1/users/me').send({ status: 'active' }).expect(400);
    await client.get(`${API}/users?role=super_admin&permissions=users.view`).expect(403);
  });

  it('counts a changed role on the very next request', async () => {
    const analyst = await as('analyst');
    await analyst.client.get(`${API}/analytics`).expect(200);
    await User.updateOne({ _id: analyst.id }, { role: 'user' });
    await analyst.client.get(`${API}/analytics`).expect(403);
  });

  it('gives nothing to someone whose role no longer exists', async () => {
    const { client } = await as('custom_gone');
    await client.get(`${API}/overview`).expect(403);
  });

  it('refuses another website using an administrator’s session', async () => {
    const boss = await as('super_admin');
    const target = await memberAs({});
    await setRole(boss, target.id, 'admin').set('Origin', 'https://evil.example').expect(403);
    expect(await roleOf(target.id)).toBe('user');
  });
});

describe('content permissions', () => {
  it('keeps each module to those who may change it', async () => {
    const owner = await memberAs({});
    const base = { ownerId: owner.id, price: 5, locality: 'Kothapet', phone: '+919876543210' };
    const bike = await Listing.create({ ...base, type: 'bike', title: 'Activa' });
    const post = await Post.create({ authorId: owner.id, text: 'Hello' });
    const business = await as('business_manager');
    await business.client.delete(`${API}/content/bikes/${bike.id}`).expect(403);
    await business.client.delete(`/api/v1/listings/${bike.id}`).expect(403);
    await business.client
      .post(`/api/v1/moderation/listing/${bike.id}/hide`)
      .send({ note: 'because' })
      .expect(403);
    await business.client.delete(`/api/v1/posts/${post.id}`).expect(403);
    expect(await Listing.countDocuments()).toBe(1);
    // A real id under the wrong module is not there, so a permission for one module never opens another.
    const manager = await as('content_manager');
    await manager.client.get(`${API}/content/events/${bike.id}`).expect(404);
    const moderator = await as('moderator');
    await moderator.client.delete(`${API}/content/bikes/${bike.id}`).expect(204);
    expect(await Listing.countDocuments()).toBe(0);
  });

  it('writes down that staff tried something they may not do', async () => {
    const analyst = await as('analyst');
    await analyst.client.get(`${API}/users`).expect(403);
    expect(await AuditLog.findOne().lean()).toMatchObject({
      action: 'access.denied',
      result: 'denied',
      actorName: 'Staff analyst',
      detail: { permission: 'users.view' },
    });
  });
});

describe('giving roles', () => {
  it('gives a badge that opens nothing, and keeps who gave it and when', async () => {
    const boss = await as('super_admin');
    const { client, id } = await memberAs({ name: 'Kiran' });
    for (const role of ['creator', 'trusted', 'owner', 'official']) {
      await setRole(boss, id, role).expect(204);
      await client.get(`${API}/overview`).expect(403);
      await setRole({ client }, id, 'admin').expect(403);
    }
    const { badges } = (await boss.client.get(`${API}/roles`)).body.data;
    expect(badges.find(({ key }) => key === 'official').userCount).toBe(1);
    await setRole(boss, id, 'user').expect(204);
    const { body } = await boss.client.get(`${API}/users/${id}/role-history`).expect(200);
    expect(body.data.map(({ from, to }) => [from, to])).toEqual([
      ['official', 'user'],
      ['owner', 'official'],
      ['trusted', 'owner'],
      ['creator', 'trusted'],
      ['user', 'creator'],
    ]);
    expect(body.data[0]).toMatchObject({ by: 'Staff super_admin', at: expect.any(String) });
    await client.get(`${API}/users/${id}/role-history`).expect(403);
  });

  it('is not for moderators or ordinary administrators', async () => {
    const { id } = await memberAs({});
    for (const role of ['moderator', 'admin']) await setRole(await as(role), id, 'creator').expect(403);
    expect(await roleOf(id)).toBe('user');
  });

  it('lets a Super Admin give and take back access, and writes it down', async () => {
    const boss = await as('super_admin');
    const { client, id } = await memberAs({ name: 'Kiran' });
    await setRole(boss, id, 'moderator').expect(204);
    await client.get(`${API}/reports`).expect(200);
    await setRole(boss, id, 'user').expect(204);
    await client.get(`${API}/reports`).expect(403);
    await setRole(boss, id, 'nonsense').expect(400);
    const log = (await boss.client.get(`${API}/audit?group=role`)).body.data;
    expect(log.map(({ detail }) => detail)).toEqual([
      { from: 'moderator', to: 'user' },
      { from: 'user', to: 'moderator' },
    ]);
  });

  it('stops anyone giving more than they have, changing themselves, or touching a Super Admin', async () => {
    await Role.create({
      key: 'custom_hr',
      name: 'HR',
      permissions: ['users.view', 'users.suspend', 'roles.view', 'roles.assign'],
    });
    const hr = await as('custom_hr');
    const boss = await as('super_admin');
    const target = await memberAs({});
    await setRole(hr, target.id, 'super_admin').expect(403);
    await setRole(hr, target.id, 'admin').expect(403);
    await setRole(hr, hr.id, 'admin').expect(403);
    await setRole(boss, boss.id, 'user').expect(403);
    await setRole(hr, boss.id, 'user').expect(403);
    await hr.client.post(`${API}/users/${boss.id}/suspend`).send({ reason: 'takeover' }).expect(403);
    // Someone who may do more than HR is out of reach too.
    const admin = await as('admin');
    await setRole(hr, admin.id, 'user').expect(403);
    expect(await Promise.all([target, hr, boss, admin].map(({ id }) => roleOf(id)))).toEqual([
      'user',
      'custom_hr',
      'super_admin',
      'admin',
    ]);
    expect(await AuditLog.countDocuments({ result: 'denied' })).toBeGreaterThan(4);
  });

  it('keeps one Super Admin even when two remove each other at the same moment', async () => {
    for (let round = 0; round < 5; round += 1) {
      await User.deleteMany({});
      const [one, two] = await Promise.all([as('super_admin', 'One'), as('super_admin', 'Two')]);
      await Promise.all([setRole(one, two.id, 'user'), setRole(two, one.id, 'user')]);
      expect(await User.countDocuments({ role: 'super_admin' })).toBeGreaterThan(0);
    }
  });

  it('asks for the password again before sensitive actions, once signing in is a while ago', async () => {
    const boss = await signUp('Big Boss');
    await User.updateOne({ _id: boss.id }, { role: 'super_admin' });
    const { id } = await memberAs({});
    const old = { createdAt: new Date(Date.now() - 3 * 3_600_000) };
    await Session.collection.updateMany({}, { $set: old });
    const refused = await setRole(boss, id, 'support').expect(403);
    expect(refused.body.error.code).toBe('confirm_needed');
    await boss.client.post('/api/v1/auth/confirm').send({ password: 'wrong one' }).expect(400);
    await boss.client.post('/api/v1/auth/confirm').send({ password: RAVI.password }).expect(204);
    await setRole(boss, id, 'support').expect(204);
  });
});

describe('custom roles', () => {
  const role = {
    name: 'Rental desk',
    description: 'Bikes and cars',
    permissions: ['bikes.approve', 'cars.update'],
  };

  it('can be made, changed, given and removed', async () => {
    const boss = await as('super_admin');
    const made = (await boss.client.post(`${API}/roles`).send(role).expect(201)).body.data;
    // Doing something in a module needs seeing it.
    expect(made).toMatchObject({
      key: 'custom_rental_desk',
      permissions: ['bikes.view', 'bikes.approve', 'cars.view', 'cars.update'],
    });
    await boss.client
      .post(`${API}/roles`)
      .send({ ...role, name: 'RENTAL desk' })
      .expect(409);
    const clerk = await memberAs({});
    await setRole(boss, clerk.id, made.key).expect(204);
    await clerk.client.get(`${API}/content/bikes`).expect(200);
    await clerk.client.get(`${API}/content/houses`).expect(403);
    await boss.client
      .put(`${API}/roles/${made.key}`)
      .send({ ...role, permissions: ['houses.view'] })
      .expect(200);
    await clerk.client.get(`${API}/content/bikes`).expect(403);
    await clerk.client.get(`${API}/content/houses`).expect(200);
    await boss.client.delete(`${API}/roles/${made.key}`).expect(409);
    await setRole(boss, clerk.id, 'user').expect(204);
    await boss.client.delete(`${API}/roles/${made.key}`).expect(204);
    expect(await Role.countDocuments()).toBe(0);
  });

  it('cannot hold more than its maker has, invented permissions, or a changed Super Admin', async () => {
    await Role.create({
      key: 'custom_maker',
      name: 'Maker',
      permissions: ['roles.view', 'roles.create', 'roles.update', 'bikes.view'],
    });
    const maker = await as('custom_maker');
    const send = (method, path, body) => maker.client[method](`${API}/roles${path}`).send(body);
    await send('post', '', { name: 'Spy', permissions: ['users.view'] }).expect(403);
    await send('post', '', { name: 'Spy', permissions: ['everything.all'] }).expect(400);
    await send('post', '', { name: 'Fine', permissions: ['bikes.view'] }).expect(201);
    await send('put', '/custom_maker', { name: 'Maker', permissions: ['bikes.view'] }).expect(403);
    await send('put', '/analyst', { name: 'Analyst', permissions: ['bikes.view'] }).expect(403);
    const boss = await as('super_admin');
    await boss.client
      .put(`${API}/roles/super_admin`)
      .send({ name: 'x y', permissions: ['bikes.view'] })
      .expect(403);
    await boss.client.delete(`${API}/roles/moderator`).expect(409);
    // A row in the database that calls itself Super Admin changes nothing.
    await Role.create({ key: 'super_admin', name: 'Weak', permissions: [] });
    await boss.client.get(`${API}/users`).expect(200);
  });

  it('lets a Super Admin change a built-in role', async () => {
    const boss = await as('super_admin');
    const analyst = await as('analyst');
    await boss.client
      .put(`${API}/roles/analyst`)
      .send({ name: 'Analyst', permissions: ['analytics.view', 'users.view'] })
      .expect(200);
    await analyst.client.get(`${API}/users`).expect(200);
    await analyst.client.get(`${API}/analytics/export`).expect(403);
  });
});

describe('the audit log', () => {
  it('cannot be changed, even by the server itself', async () => {
    const boss = await as('super_admin');
    const { id } = await memberAs({});
    await setRole(boss, id, 'support').expect(204);
    const entry = await AuditLog.findOne();
    await expect(AuditLog.updateOne({ _id: entry._id }, { note: 'x' })).rejects.toThrow(/only be added/);
    await expect(AuditLog.deleteOne({ _id: entry._id })).rejects.toThrow(/only be added/);
    entry.note = 'x';
    await expect(entry.save()).rejects.toThrow(/only be added/);
    for (const method of ['put', 'patch', 'delete'])
      await boss.client[method](`${API}/audit/${entry.id}`).expect(404);
  });

  it('never holds a password, and exports safely', async () => {
    const boss = await as('super_admin', '=HYPERLINK("http://evil")');
    const person = { name: 'New Person', email: 'new@example.com', password: 'very secret words' };
    const { body } = await boss.client.post(`${API}/users`).send(person).expect(201);
    expect(JSON.stringify(body)).not.toMatch(/secret|hash/i);
    expect(JSON.stringify(await AuditLog.find().lean())).not.toContain('secret');
    const csv = await boss.client.get(`${API}/audit/export`).expect(200);
    expect(csv.headers['content-type']).toMatch('text/csv');
    expect(csv.text).toContain(`"'=HYPERLINK(""http://evil"")"`);
  });
});
