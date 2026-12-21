import { createHash } from 'node:crypto';
import { describe, expect, it } from 'vitest';
import { browser, RAVI, useDatabase } from '../../../test/helpers.js';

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
