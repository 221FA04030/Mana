import { afterEach, describe, expect, it, vi } from 'vitest';
import { browser, signUp, useDatabase, member } from '../../../test/helpers.js';
import { User } from '../users/user.model.js';
import { Comment } from './comment.model.js';
import { Post } from './post.model.js';
import { PostLike } from './postLike.model.js';

useDatabase();
afterEach(() => vi.unstubAllGlobals());

const POSTS = '/api/v1/posts';
const create = async (client, body = {}) =>
  (
    await client
      .post(POSTS)
      .send({ text: 'Hello Tenali', ...body })
      .expect(201)
  ).body.data;
const get = async (client, id) => (await client.get(`${POSTS}/${id}`).expect(200)).body.data;

describe('posts', () => {
  it('needs an account to post, not to read', async () => {
    await browser().post(POSTS).send({ text: 'Hi' }).expect(401);
    const { client, id } = await signUp();
    const post = await create(client, { locality: 'Morrispet' });
    const seen = await get(await member(), post.id);
    expect(seen).toMatchObject({
      text: 'Hello Tenali',
      locality: 'Morrispet',
      likedByMe: false,
      canDelete: false,
    });
    expect(seen.author).toEqual({
      id,
      name: 'Ravi Teja',
      avatarUrl: null,
      role: 'user',
      attribution: 'Posted by Member',
    });
    expect((await get(client, post.id)).canDelete).toBe(true);
  });

  it.each([
    { text: '  ' },
    { text: 'x'.repeat(1001) },
    { likeCount: 99 },
    { photoIds: ['mana/post/other/x'] },
  ])('refuses %j', async (body) => {
    const { client } = await signUp();
    await client
      .post(POSTS)
      .send({ text: 'ok', ...body })
      .expect(400);
  });

  it('pages newest first, filtered by locality and author', async () => {
    const { client, id } = await signUp();
    const other = await signUp('Sita Devi');
    const rows = Array.from({ length: 25 }, (_, i) => ({
      authorId: id,
      text: `Post ${i}`,
      locality: i % 5 ? 'Kothapet' : 'Morrispet',
      createdAt: new Date(2026, 0, 1, 0, i),
    }));
    await Post.insertMany(rows);
    const list = async (query) => (await client.get(POSTS).query(query).expect(200)).body;
    const first = await list({});
    const second = await list({ page: 2 });
    expect(first.data[0].text).toBe('Post 24');
    expect([first.data.length, first.meta.hasMore, second.data.length, second.meta.hasMore]).toEqual([
      20,
      true,
      5,
      false,
    ]);
    expect((await list({ locality: 'Morrispet' })).data).toHaveLength(5);
    expect((await list({ author: other.id })).data).toEqual([]);
  });

  it('counts one like per person, however often it is pressed', async () => {
    const { client } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const { id } = await create(client);
    await Promise.all([1, 2, 3].map(() => sita.put(`${POSTS}/${id}/like`).expect(200)));
    await client.put(`${POSTS}/${id}/like`).expect(200);
    expect(await get(sita, id)).toMatchObject({ likeCount: 2, likedByMe: true });
    await sita.delete(`${POSTS}/${id}/like`).expect(200);
    const again = await sita.delete(`${POSTS}/${id}/like`).expect(200);
    expect(again.body.data).toEqual({ likedByMe: false, likeCount: 1 });
  });

  it('adds and removes comments; only the writer or an admin may remove one', async () => {
    const { client } = await signUp();
    const sita = await signUp('Sita Devi');
    const { id } = await create(client);
    const comments = `${POSTS}/${id}/comments`;
    const { body } = await sita.client.post(comments).send({ text: 'Nice!' }).expect(201);
    expect(body.data.author.name).toBe('Sita Devi');
    expect((await get(client, id)).commentCount).toBe(1);
    await client.delete(`${comments}/${body.data.id}`).expect(403);
    await User.updateOne({ name: 'Ravi Teja' }, { role: 'admin' });
    await client.delete(`${comments}/${body.data.id}`).expect(204);
    expect((await (await member()).get(comments).expect(200)).body.data).toEqual([]);
    expect((await get(client, id)).commentCount).toBe(0);
  });

  it('lets only its author edit a post, keeping its likes and comments', async () => {
    const { client, id: userId } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const [kept, dropped, added] = ['one', 'two', 'three'].map((name) => `mana/post/${userId}/${name}`);
    const { id, isEdited } = await create(client, {
      locality: 'Morrispet',
      topic: 'question',
      photoIds: [kept, dropped],
    });
    expect(isEdited).toBe(false);
    await sita.put(`${POSTS}/${id}/like`).expect(200);
    await sita.post(`${POSTS}/${id}/comments`).send({ text: 'Hi' }).expect(201);

    const cloud = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', cloud);
    const change = { text: 'Hello again', photoIds: [kept, added] };
    await browser().put(`${POSTS}/${id}`).send(change).expect(401);
    await sita.put(`${POSTS}/${id}`).send(change).expect(403);
    await User.updateOne({ name: 'Sita Devi' }, { role: 'admin' });
    await sita.put(`${POSTS}/${id}`).send(change).expect(403);
    await client.put(`${POSTS}/${id}`).send({ text: ' ' }).expect(400);
    await client
      .put(`${POSTS}/${id}`)
      .send({ text: 'Hi', photoIds: ['mana/post/other/x'] })
      .expect(400);
    expect(cloud).not.toHaveBeenCalled();

    const { body } = await client.put(`${POSTS}/${id}`).send(change).expect(200);
    expect(body.data).toMatchObject({ text: 'Hello again', topic: null, isEdited: true, canEdit: true });
    expect(body.data.locality).toBeUndefined();
    expect(body.data).toMatchObject({ likeCount: 1, commentCount: 1 });
    expect(body.data.photos.map((photo) => photo.id)).toEqual([kept, added]);
    expect(cloud.mock.calls.map(([, request]) => request.body.get('public_id'))).toEqual([dropped]);
    expect(await get(sita, id)).toMatchObject({ text: 'Hello again', canEdit: false });
  });

  it('does not let the author change a post a moderator hid', async () => {
    const { client } = await signUp();
    const { id } = await create(client);
    await Post.updateOne({ _id: id }, { status: 'hidden' });
    await client.put(`${POSTS}/${id}`).send({ text: 'Back again' }).expect(404);
  });

  it('deletes a post with its likes, comments and photos', async () => {
    const { client, id: userId } = await signUp();
    const { client: sita } = await signUp('Sita Devi');
    const photo = `mana/post/${userId}/one`;
    const { id } = await create(client, { photoIds: [photo] });
    await sita.put(`${POSTS}/${id}/like`);
    await sita.post(`${POSTS}/${id}/comments`).send({ text: 'Hi' });
    await sita.delete(`${POSTS}/${id}`).expect(403);

    const cloud = vi.fn(async () => new Response('{}'));
    vi.stubGlobal('fetch', cloud);
    await client.delete(`${POSTS}/${id}`).expect(204);
    expect(cloud.mock.calls[0][0]).toBe('https://api.cloudinary.com/v1_1/demo/image/destroy');
    expect(cloud.mock.calls[0][1].body.get('public_id')).toBe(photo);
    await client.get(`${POSTS}/${id}`).expect(404);
    expect(await PostLike.countDocuments()).toBe(0);
    expect(await Comment.countDocuments()).toBe(0);
  });

  it('treats a hidden post and an impossible id as not found', async () => {
    const { client } = await signUp();
    const { id } = await create(client);
    await Post.updateOne({ _id: id }, { status: 'hidden' });
    await client.get(`${POSTS}/${id}`).expect(404);
    await client.put(`${POSTS}/${id}/like`).expect(404);
    await client.get(`${POSTS}/not-an-id`).expect(404);
  });
});

describe('who a post is by', () => {
  it('follows the role on the account, on old posts too, and never what the request says', async () => {
    const { client, id } = await signUp();
    await client.post(POSTS).send({ text: 'Trust me', role: 'official' }).expect(400);
    await client
      .post(POSTS)
      .send({ text: 'Trust me', author: { role: 'admin' } })
      .expect(400);
    const post = await create(client);
    await client.post(`${POSTS}/${post.id}/comments`).send({ text: 'First' }).expect(201);
    const shown = {
      user: ['user', 'Posted by Member'],
      creator: ['creator', 'Posted by Creator'],
      trusted: ['trusted', 'Posted by Trusted Contributor'],
      owner: ['business_owner', 'Posted by Business'],
      moderator: ['moderator', 'Posted by Moderator'],
      admin: ['admin', 'Posted by Admin'],
      super_admin: ['admin', 'Posted by Admin'],
      official: ['official', 'Posted by Official'],
      support: ['user', 'Posted by Member'], // which staff someone is stays inside the admin pages
      custom_desk: ['user', 'Posted by Member'],
    };
    for (const [stored, [role, attribution]] of Object.entries(shown)) {
      await User.updateOne({ _id: id }, { role: stored });
      const visitor = await member();
      const read = async (path) => (await visitor.get(`/api/v1${path}`).expect(200)).body.data;
      const [one, list, comments, home] = await Promise.all([
        read(`/posts/${post.id}`),
        read('/posts'),
        read(`/posts/${post.id}/comments`),
        read('/home'),
      ]);
      for (const { author } of [one, list[0], comments[0], home.community[0]])
        expect(author, stored).toMatchObject({ role, attribution });
    }
  });
});

describe('public profile and reports', () => {
  it('shows a person without their email', async () => {
    const { id } = await signUp();
    const { body } = await (await member()).get(`/api/v1/users/${id}`).expect(200);
    expect(Object.keys(body.data).sort()).toEqual([
      'attribution',
      'avatarUrl',
      'id',
      'isBlocked',
      'joinedAt',
      'locality',
      'name',
      'role',
    ]);
  });

  it('keeps one report per person per item', async () => {
    const { client } = await signUp();
    const { id } = await create(client);
    const report = (body) =>
      client.post('/api/v1/reports').send({ kind: 'post', targetId: id, reason: 'spam', ...body });
    await report().expect(204);
    await report({ reason: 'scam' }).expect(204);
    await report({ reason: 'boring' }).expect(400);
    await report({ kind: 'listing' }).expect(404);
    const { Report } = await import('../reports/report.model.js');
    expect((await Report.find().lean()).map((r) => r.reason)).toEqual(['scam']);
  });
});
