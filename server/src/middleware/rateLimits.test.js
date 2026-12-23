import { describe, expect, it } from 'vitest';
import { memberAs, useDatabase } from '../../test/helpers.js';
import { Post } from '../modules/posts/post.model.js';

useDatabase();

describe('limits for one member', () => {
  it('stops a flood of likes with a clear answer, and leaves reading open', async () => {
    const { client, id } = await memberAs({});
    const post = await Post.create({ authorId: id, text: 'Hello' });
    const like = () => client.put(`/api/v1/posts/${post.id}/like`);
    for (let sent = 0; sent < 300; sent += 50) {
      const answers = await Promise.all(Array.from({ length: 50 }, like));
      expect(answers.every(({ status }) => status === 200)).toBe(true);
    }
    const refused = await like().expect(429);
    expect(refused.body.error).toMatchObject({ code: 'too_many', message: expect.stringMatching(/wait/) });
    expect(refused.headers['retry-after']).toBeTruthy();
    await client.get('/api/v1/posts').expect(200);
  }, 30_000);

  it('stops endless searching', async () => {
    const { client } = await memberAs({});
    const search = () => client.get('/api/v1/search?q=zz');
    for (let sent = 0; sent < 200; sent += 50) await Promise.all(Array.from({ length: 50 }, search));
    await search().expect(429);
  }, 30_000);
});
