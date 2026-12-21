import { beforeEach, describe, expect, it } from 'vitest';
import { browser, signUp, signUpAdmin, useDatabase, member } from '../../../test/helpers.js';
import { Place } from '../places/place.model.js';

useDatabase();
const API = '/api/v1';
let ravi;
let sita;
let admin;
let post;
beforeEach(async () => {
  ravi = await signUp();
  sita = await signUp('Sita Devi');
  admin = await signUpAdmin();
  post = (await ravi.client.post(`${API}/posts`).send({ text: 'Free money' }).expect(201)).body.data;
});
const report = (who, kind, targetId, extra) =>
  who.client.post(`${API}/reports`).send({ kind, targetId, reason: 'scam', ...extra });
const reported = async () => (await admin.get(`${API}/moderation/reports`).expect(200)).body.data;
const act = (action, body, kind = 'post', id = post.id) =>
  admin.post(`${API}/moderation/${kind}/${id}/${action}`).send(body);

describe('moderation', () => {
  it('is only for admins', async () => {
    await browser().get(`${API}/moderation/reports`).expect(401);
    await ravi.client.get(`${API}/moderation/summary`).expect(403);
    await sita.client.post(`${API}/moderation/post/${post.id}/hide`).send({ note: 'x' }).expect(403);
  });

  it('groups reports, most reported first, without naming who reported', async () => {
    const other = (await ravi.client.post(`${API}/posts`).send({ text: 'Other' })).body.data;
    await report(sita, 'post', other.id).expect(204);
    await report(sita, 'post', post.id, { note: 'Asks for a deposit' }).expect(204);
    await report(ravi, 'post', post.id, { reason: 'spam' }).expect(204);
    const rows = await reported();
    expect(rows.map((r) => [r.card.text, r.count])).toEqual([
      ['Free money', 2],
      ['Other', 1],
    ]);
    expect(rows[0].reports[0]).toEqual({ reason: 'scam', note: 'Asks for a deposit' });
    expect(JSON.stringify(rows)).not.toContain(sita.id);
    expect((await admin.get(`${API}/moderation/summary`)).body.data).toEqual({ reported: 2, waiting: 0 });
  });

  it('hides a post with a reason, and can bring it back', async () => {
    await report(sita, 'post', post.id);
    await act('hide', {}).expect(400);
    await act('hide', { note: 'This is a scam' }).expect(204);
    expect(await reported()).toEqual([]);
    await (await member()).get(`${API}/posts/${post.id}`).expect(404);
    await ravi.client.get(`${API}/posts/${post.id}`).expect(404);
    expect((await admin.get(`${API}/posts/${post.id}`).expect(200)).body.data.isHidden).toBe(true);
    const [news] = (await ravi.client.get(`${API}/notifications`)).body.data;
    expect(news).toMatchObject({ outcome: 'hidden', note: 'This is a scam', canOpen: false });

    await act('restore').expect(204);
    await (await member()).get(`${API}/posts/${post.id}`).expect(200);
    await act('restore').expect(404);
  });

  it('closes reports when there is nothing wrong, until someone reports again', async () => {
    await report(sita, 'post', post.id);
    await act('keep').expect(204);
    expect(await reported()).toEqual([]);
    await (await member()).get(`${API}/posts/${post.id}`).expect(200);
    await report(sita, 'post', post.id);
    expect(await reported()).toHaveLength(1);
  });

  it('hides a place with the reason on its page', async () => {
    const row = { ownerId: ravi.id, type: 'business', name: 'Shop', category: 'Books', locality: 'Kothapet' };
    const place = await Place.create({ ...row, status: 'approved' });
    await act('hide', { note: 'Closed down' }, 'place', place.id).expect(204);
    const mine = (await ravi.client.get(`${API}/places/${place.id}`)).body.data;
    expect(mine.review).toMatchObject({ status: 'hidden', note: 'Closed down' });
  });
});

describe('saving', () => {
  it('saves places and events next to listings, and leaves out what is not live', async () => {
    const row = { ownerId: ravi.id, type: 'business', name: 'Shop', category: 'Books', locality: 'Kothapet' };
    const place = await Place.create({ ...row, status: 'approved' });
    const url = `${API}/saved/place/${place.id}`;
    await browser().put(url).expect(401);
    await sita.client.put(url).expect(200);
    const saved = async () => (await sita.client.get(`${API}/saved`).expect(200)).body.data;
    expect(await saved()).toMatchObject([{ kind: 'place', id: place.id, card: { name: 'Shop' } }]);
    expect((await sita.client.get(`${API}/places/${place.id}`)).body.data.isSaved).toBe(true);
    await place.updateOne({ status: 'hidden' });
    expect(await saved()).toEqual([]);
    await sita.client.put(`${API}/saved/post/${post.id}`).expect(404);
    await sita.client.put(`${API}/saved/event/${place.id}`).expect(404);
  });
});
