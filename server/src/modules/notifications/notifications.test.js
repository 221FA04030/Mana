import { beforeEach, describe, expect, it } from 'vitest';
import { browser, signUp, signUpAdmin, useDatabase } from '../../../test/helpers.js';
import { Notification } from './notification.model.js';

useDatabase();
const API = '/api/v1';
let ravi;
let sita;
let post;
beforeEach(async () => {
  ravi = await signUp();
  sita = await signUp('Sita Devi');
  post = (await ravi.client.post(`${API}/posts`).send({ text: 'Hello Tenali' }).expect(201)).body.data;
});
const news = async (who = ravi) => (await who.client.get(`${API}/notifications`).expect(200)).body.data;
const unread = async () => (await ravi.client.get(`${API}/notifications/unread`)).body.data.count;
const like = (who) => who.client.put(`${API}/posts/${post.id}/like`).expect(200);
const comment = (who) => who.client.post(`${API}/posts/${post.id}/comments`).send({ text: 'Hi' }).expect(201);

describe('notifications', () => {
  it('tells the author about likes and comments, together per post', async () => {
    const kiran = await signUp('Kiran K');
    await like(sita);
    await like(kiran);
    await comment(sita);
    await comment(sita);
    const list = await news();
    expect(list.map((n) => [n.type, n.actor.name, n.others])).toEqual([
      ['comment', 'Sita Devi', 0],
      ['like', 'Kiran K', 1],
    ]);
    expect(list[0]).toMatchObject({ kind: 'post', targetName: 'Hello Tenali', canOpen: true, isNew: true });
    expect(await unread()).toBe(2);
    expect(await news(sita)).toEqual([]);
  });

  it('says nothing about what people do to their own posts', async () => {
    await like(ravi);
    await comment(ravi);
    expect(await news()).toEqual([]);
  });

  it('marks only what was seen as read, and starts afresh after that', async () => {
    await like(sita);
    const [{ at }] = await news();
    await comment(sita);
    await ravi.client.post(`${API}/notifications/read`).send({ until: at }).expect(204);
    expect(await unread()).toBe(1);
    await like(await signUp('Kiran K'));
    const again = (await news()).find((n) => n.type === 'like');
    expect(again).toMatchObject({ others: 0, isNew: true, actor: { name: 'Kiran K' } });
  });

  it('tells the owner what an admin decided, with the reason', async () => {
    const admin = await signUpAdmin();
    const body = {
      type: 'business',
      name: 'Shop',
      category: 'Books',
      locality: 'Kothapet',
      address: 'Main Rd',
    };
    const place = (await ravi.client.post(`${API}/places`).send(body).expect(201)).body.data;
    const decision = { decision: 'rejected', note: 'Add a phone', version: place.review.version };
    await admin.patch(`${API}/places/${place.id}/review`).send(decision).expect(200);
    expect(await news()).toMatchObject([
      {
        type: 'decision',
        outcome: 'rejected',
        note: 'Add a phone',
        kind: 'place',
        targetName: 'Shop',
        actor: null,
      },
    ]);
  });

  it('forgets news about a deleted post, and is private', async () => {
    await like(sita);
    await ravi.client.delete(`${API}/posts/${post.id}`).expect(204);
    expect(await Notification.countDocuments()).toBe(0);
    await browser().get(`${API}/notifications`).expect(401);
  });
});
