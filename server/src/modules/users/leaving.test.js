import mongoose from 'mongoose';
import { describe, expect, it } from 'vitest';
import { memberAs, RAVI, signUp, signUpAs, useDatabase } from '../../../test/helpers.js';
import { AuditLog } from '../audit/audit.model.js';
import { Listing } from '../listings/listing.model.js';
import { Comment } from '../posts/comment.model.js';
import { Post } from '../posts/post.model.js';
import { User } from './user.model.js';

useDatabase();
const API = '/api/v1';
const password = RAVI.password;
const phone = '+919876543210';
const sell = (ownerId, title = 'Old sofa') =>
  Listing.create({
    ownerId,
    title,
    type: 'product',
    price: 500,
    phone,
    locality: 'Kothapet',
    category: 'furniture',
    condition: 'good',
  });
/** Every document anywhere that still names this id. */
async function traces(id) {
  const found = [];
  for (const [name, Model] of Object.entries(mongoose.models)) {
    if (name === 'AuditLog') continue;
    for (const doc of await Model.find().lean()) if (JSON.stringify(doc).includes(id)) found.push(name);
  }
  return found;
}

describe('deleting one’s own account', () => {
  it('needs a session and the right password', async () => {
    const ravi = await signUp();
    await ravi.client.delete(`${API}/users/me`).send({ password: 'not mine' }).expect(400);
    await ravi.client.delete(`${API}/users/me`).send({}).expect(400);
    expect(await User.countDocuments()).toBe(1);
    await ravi.client.post(`${API}/auth/logout`).expect(204);
    await ravi.client.delete(`${API}/users/me`).send({ password }).expect(401);
  });

  it('takes everything of theirs along, and nothing of anyone else', async () => {
    const ravi = await signUp();
    const kiran = await memberAs({ name: 'Kiran' });
    const theirs = await Post.create({ authorId: kiran.id, text: 'Hello Tenali' });
    const own = await Post.create({ authorId: ravi.id, text: 'Mine' });
    const sofa = await sell(ravi.id);
    await ravi.client.post(`${API}/posts/${theirs._id}/comments`).send({ text: 'Hi' }).expect(201);
    await ravi.client.put(`${API}/posts/${theirs._id}/like`).expect(200);
    await kiran.client.post(`${API}/posts/${own._id}/comments`).send({ text: 'Nice' }).expect(201);
    await kiran.client.put(`${API}/saved/listing/${sofa._id}`);
    await ravi.client.patch(`${API}/notifications/preferences`).send({ pushEnabled: true }).expect(200);
    await kiran.client.put(`${API}/users/${ravi.id}/block`).expect(204);
    expect((await traces(ravi.id)).length).toBeGreaterThan(5);

    await ravi.client.delete(`${API}/users/me`).send({ password }).expect(204);
    expect(await traces(ravi.id)).toEqual([]);
    expect((await ravi.client.get(`${API}/auth/me`)).body.data).toBeNull();
    await ravi.client.post(`${API}/auth/login`).send({ email: ravi.email, password }).expect(401);
    expect(await Post.findById(theirs._id).lean()).toMatchObject({ likeCount: 0, commentCount: 0 });
    expect(await Comment.countDocuments()).toBe(0);
    await signUp(); // the address is free again
  });

  it('asks someone without a password for a fresh sign-in', async () => {
    const mira = await memberAs({ googleId: 'g-1' });
    const old = new Date(Date.now() - 3_600_000);
    const sessions = mongoose.connection.collection('sessions');
    await sessions.updateOne({ userId: mira.user._id }, { $set: { createdAt: old } });
    await mira.client.delete(`${API}/users/me`).send({}).expect(400);
    await sessions.updateOne({ userId: mira.user._id }, { $set: { createdAt: new Date() } });
    await mira.client.delete(`${API}/users/me`).send({}).expect(204);
  });

  it('keeps the last Super Admin, and leaves a line in the audit log for staff', async () => {
    const boss = await signUpAs('super_admin');
    await boss.client.delete(`${API}/users/me`).send({ password }).expect(409);
    expect((await User.findById(boss.id)).role).toBe('super_admin');
    const helper = await signUpAs('moderator');
    await helper.client.delete(`${API}/users/me`).send({ password }).expect(204);
    expect(await AuditLog.countDocuments({ action: 'user.delete', actorId: helper.id })).toBe(1);
  });
});

describe('blocking someone', () => {
  const texts = async (client, path) =>
    (await client.get(`${API}${path}`).expect(200)).body.data.map((one) => one.text ?? one.title);

  it('hides what they post, comment and sell, everywhere, until unblocked', async () => {
    const [mira, troll] = [await memberAs({}), await memberAs({ name: 'Troll' })];
    const mine = await Post.create({ authorId: mira.id, text: 'Zebra seen' });
    const bad = await Post.create({ authorId: troll.id, text: 'Zebra insult' });
    await sell(troll.id, 'Zebra rug');
    await troll.client.post(`${API}/posts/${mine._id}/comments`).send({ text: 'Bad words' }).expect(201);
    const seen = async () => ({
      posts: await texts(mira.client, '/posts'),
      theirs: await texts(mira.client, `/posts?author=${troll.id}`),
      sale: await texts(mira.client, '/listings?type=product'),
      comments: await texts(mira.client, `/posts/${mine._id}/comments`),
      found: (await mira.client.get(`${API}/search?q=zebra`)).body.data.flatMap(({ items }) => items).length,
      home: (await mira.client.get(`${API}/home`)).body.data,
    });
    const before = await seen();
    expect(before).toMatchObject({
      theirs: ['Zebra insult'],
      sale: ['Zebra rug'],
      comments: ['Bad words'],
      found: 3,
    });

    await mira.client.put(`${API}/users/${troll.id}/block`).expect(204);
    await mira.client.put(`${API}/users/${troll.id}/block`).expect(204); // twice is once
    const after = await seen();
    expect(after).toMatchObject({ posts: ['Zebra seen'], theirs: [], sale: [], comments: [], found: 1 });
    expect(after.home.community).toHaveLength(1);
    expect(after.home.marketplace).toHaveLength(0);
    await mira.client.get(`${API}/posts/${bad._id}`).expect(404);
    expect((await mira.client.get(`${API}/users/${troll.id}`)).body.data.isBlocked).toBe(true);
    expect((await mira.client.get(`${API}/users/blocked`)).body.data).toMatchObject([{ name: 'Troll' }]);
    expect((await troll.client.get(`${API}/users/blocked`)).body.data).toEqual([]);

    await mira.client.delete(`${API}/users/${troll.id}/block`).expect(204);
    expect((await seen()).posts).toHaveLength(2);
  });

  it('keeps them from commenting, liking and getting the phone number', async () => {
    const [mira, troll] = [await memberAs({}), await memberAs({})];
    const post = await Post.create({ authorId: mira.id, text: 'Hello' });
    const sofa = await sell(mira.id);
    await mira.client.put(`${API}/users/${troll.id}/block`).expect(204);
    await troll.client.post(`${API}/posts/${post._id}/comments`).send({ text: 'Hey' }).expect(403);
    await troll.client.put(`${API}/posts/${post._id}/like`).expect(403);
    await troll.client.post(`${API}/listings/${sofa._id}/contact`).expect(403);
  });

  it('is only for other people, who exist, and members', async () => {
    const mira = await memberAs({});
    await mira.client.put(`${API}/users/${mira.id}/block`).expect(400);
    await mira.client.put(`${API}/users/${'a'.repeat(24)}/block`).expect(404);
    await mira.client.put(`${API}/users/nonsense/block`).expect(404);
  });
});
