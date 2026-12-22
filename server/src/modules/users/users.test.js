import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { browser, member, memberAs, RAVI, useDatabase } from '../../../test/helpers.js';
import { Favourite } from '../favourites/favourite.model.js';
import { Listing } from '../listings/listing.model.js';
import { Post } from '../posts/post.model.js';

useDatabase();
async function signedIn(overrides) {
  const client = browser(overrides);
  const { body } = await client.post('/api/v1/auth/register').send(RAVI).expect(201);
  return { client, id: body.data.id };
}
const sign = (client) => client.post('/api/v1/uploads/sign').send({ purpose: 'avatar' });
const update = (client, body) => client.patch('/api/v1/users/me').send(body);

describe('profile', () => {
  it('needs a session', async () => {
    await update(browser(), { name: 'Someone' }).expect(401);
    await sign(browser()).expect(401);
  });

  it('changes and clears details', async () => {
    const { client } = await signedIn();
    const changed = await update(client, { name: 'Ravi K', locality: 'Kothapet' }).expect(200);
    expect(changed.body.data).toMatchObject({ name: 'Ravi K', locality: 'Kothapet' });
    expect((await update(client, { locality: null })).body.data).toMatchObject({
      name: 'Ravi K',
      locality: null,
    });
  });

  it('cannot raise its own role', async () => {
    const { client } = await signedIn();
    await update(client, { role: 'admin' }).expect(400);
    expect((await client.get('/api/v1/auth/me')).body.data.role).toBe('user');
  });
});

describe('activity counts', () => {
  const counts = async (client) => (await client.get('/api/v1/users/me/activity').expect(200)).body.data;

  it('needs a session', () => browser().get('/api/v1/users/me/activity').expect(401));

  it('starts at zero', async () => {
    expect(await counts(await member())).toEqual({ posts: 0, likes: 0, saved: 0, comments: 0 });
  });

  it('counts what this person did, and nobody else', async () => {
    const [mine, other] = [await memberAs({}), await memberAs({})];
    const [post] = await Post.create([
      { authorId: mine.id, text: 'Mine' },
      { authorId: mine.id, text: 'Taken down', status: 'hidden' },
      { authorId: other.id, text: 'Theirs' },
    ]);
    const path = `/api/v1/posts/${post._id}`;
    await mine.client.put(`${path}/like`).expect(200);
    await other.client.put(`${path}/like`).expect(200);
    await mine.client.post(`${path}/comments`).send({ text: 'First' }).expect(201);
    await mine.client.post(`${path}/comments`).send({ text: 'Second' }).expect(201);
    expect(await counts(mine.client)).toEqual({ posts: 1, likes: 1, saved: 0, comments: 2 });
    expect(await counts(other.client)).toEqual({ posts: 1, likes: 1, saved: 0, comments: 0 });
  });

  it('leaves out saved things that are no longer shown', async () => {
    const { client, id } = await memberAs({});
    const listing = {
      ownerId: id,
      type: 'product',
      title: 'Chair',
      price: 100,
      condition: 'good',
      locality: 'Kothapet',
      phone: '+919876543210',
    };
    const made = await Listing.insertMany([
      { ...listing, status: 'active' },
      { ...listing, status: 'closed' },
    ]);
    await Favourite.insertMany(made.map((one) => ({ userId: id, kind: 'listing', targetId: one._id })));
    expect((await counts(client)).saved).toBe(1);
  });
});

describe('photo uploads', () => {
  it('signs an upload into the person’s own folder, keeping the secret', async () => {
    const { client, id } = await signedIn();
    const { body } = await sign(client).expect(200);
    const { signature, api_key: apiKey, ...params } = body.data.fields;
    expect(params.public_id).toMatch(new RegExp(`^mana/avatar/${id}/`));
    expect(apiKey).toBe('key');
    const text = Object.keys(params)
      .sort()
      .map((k) => `${k}=${params[k]}`)
      .join('&');
    expect(signature).toBe(createHash('sha1').update(`${text}top-secret`).digest('hex'));
    expect(JSON.stringify(body)).not.toContain('top-secret');

    const saved = await update(client, { avatarId: params.public_id }).expect(200);
    expect(saved.body.data.avatarUrl).toContain(`https://res.cloudinary.com/demo/image/upload/`);
  });

  it.each(['mana/avatar/someone-else/x', 'https://evil.example/x.png'])(
    'refuses the photo %s',
    async (avatarId) => {
      const { client } = await signedIn();
      await update(client, { avatarId }).expect(400);
    },
  );

  it('refuses a path that climbs out of the folder', async () => {
    const { client, id } = await signedIn();
    await update(client, { avatarId: `mana/avatar/${id}/../x` }).expect(400);
  });

  it('says so when it is not set up', async () => {
    const { client } = await signedIn({ cloudinary: undefined });
    await sign(client).expect(503);
  });
});
