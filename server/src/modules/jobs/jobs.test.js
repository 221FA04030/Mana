import { beforeEach, describe, expect, it } from 'vitest';
import { member, signUp, signUpAdmin, signUpAs, useDatabase } from '../../../test/helpers.js';
import { dayInTenali } from '../../utils/tenaliTime.js';
import { Notification } from '../notifications/notification.model.js';
import { Job } from './job.model.js';
import { JobApplication } from './jobApplication.model.js';

useDatabase();
const JOBS = '/api/v1/jobs';
const DAY = 86_400_000;
const inDays = (n) => dayInTenali(new Date(Date.now() + n * DAY));
const BODY = {
  title: 'Shop assistant',
  company: 'Meena Tailors',
  category: 'retail_shops',
  description: 'Help customers at the counter.',
  experience: 'none',
  employmentType: 'full_time',
  salaryFrom: 10000,
  salaryTo: 14000,
  salaryPer: 'month',
  locality: 'Kothapet',
  phone: '9876543210',
  applyBy: 'mana',
};
const ME = { name: 'Sita Devi', email: 'sita@example.com', phone: '9876501234', message: 'I live nearby.' };

let owner;
let sita;
beforeEach(async () => {
  owner = await signUp();
  sita = await signUp('Sita Devi');
});
const create = async (extra = {}, who = owner) =>
  (
    await who.client
      .post(JOBS)
      .send({ ...BODY, ...extra })
      .expect(201)
  ).body.data;
/** A job everyone can see. */
async function live(extra) {
  const job = await create(extra);
  await Job.updateOne({ _id: job.id }, { status: 'approved' });
  return job;
}
const apply = (job, who = sita, extra = {}) =>
  who.client.post(`${JOBS}/${job.id}/applications`).send({ ...ME, ...extra });
const titles = async (query = {}) =>
  (await (await member()).get(JOBS).query(query).expect(200)).body.data.map(({ title }) => title);

describe('jobs', () => {
  it('waits for an admin, then everyone sees it', async () => {
    const job = await create({ deadline: inDays(10) });
    expect(job).toMatchObject({
      isMine: true,
      isOpen: true,
      applicationCount: 0,
      review: { status: 'pending' },
    });
    expect(await titles()).toEqual([]);
    await sita.client.get(`${JOBS}/${job.id}`).expect(404);
    const admin = await signUpAdmin();
    const { version } = job.review;
    await admin.patch(`${JOBS}/${job.id}/review`).send({ decision: 'approved', version }).expect(200);
    expect(await titles()).toEqual(['Shop assistant']);
    const seen = (await sita.client.get(`${JOBS}/${job.id}`).expect(200)).body.data;
    expect(seen).toMatchObject({ isMine: false, review: null, appliedAt: null, responsibilities: null });
    expect(seen).not.toHaveProperty('applicationCount');
  });

  it.each([
    ['title', { title: '' }],
    ['category', { category: 'astronaut' }],
    ['salaryTo', { salaryTo: 5 }],
    ['deadline', { deadline: inDays(-2) }],
    ['applyUrl', { applyBy: 'link' }],
    ['applyUrl', { applyBy: 'link', applyUrl: 'http://example.com' }],
    ['phone', { phone: '' }],
  ])('points at a bad %s', async (field, extra) => {
    const res = await owner.client
      .post(JOBS)
      .send({ ...BODY, ...extra })
      .expect(400);
    expect(res.body.error.details[0].field).toBe(field);
  });

  it('refuses fields nobody may set, and a logo that is not theirs', async () => {
    for (const extra of [
      { status: 'approved' },
      { salaryMonthly: 1 },
      { photoIds: [`mana/job/${sita.id}/a`] },
    ])
      await owner.client
        .post(JOBS)
        .send({ ...BODY, ...extra })
        .expect(400);
  });

  it('does not post the same job twice', async () => {
    await create();
    await owner.client
      .post(JOBS)
      .send({ ...BODY, title: 'SHOP assistant' })
      .expect(409);
    await create({ locality: 'Morrispet' });
    await create({}, sita);
  });

  it('searches and filters, comparing pay by the month', async () => {
    await live();
    await live({
      title: 'Developer',
      category: 'software_it',
      salaryFrom: 360000,
      salaryTo: undefined,
      salaryPer: 'year',
      locality: 'Bose Road',
    });
    await live({ title: 'Tutor', employmentType: 'part_time', experience: 'over_5', salaryFrom: 200, salaryTo: undefined, salaryPer: 'hour' }); // prettier-ignore
    await live({ title: 'Helper', salaryFrom: undefined, salaryTo: undefined });
    expect(await titles()).toEqual(['Helper', 'Tutor', 'Developer', 'Shop assistant']);
    expect(await titles({ q: 'software' })).toEqual(['Developer']);
    expect(await titles({ category: 'software_it' })).toEqual(['Developer']);
    expect(await titles({ locality: 'Bose Road' })).toEqual(['Developer']);
    expect(await titles({ employmentType: 'part_time' })).toEqual(['Tutor']);
    expect(await titles({ experience: 'over_5' })).toEqual(['Tutor']);
    expect(await titles({ minSalary: 20000, sort: 'salary' })).toEqual(['Tutor', 'Developer']);
    await (await member()).get(`${JOBS}?category=nothing`).expect(400);
  });

  it('lets only the owner edit, and the owner or an administrator close', async () => {
    const job = await live();
    await sita.client.put(`${JOBS}/${job.id}`).send(BODY).expect(403);
    await sita.client.delete(`${JOBS}/${job.id}`).expect(403);
    const state = (who, value) => who.patch(`${JOBS}/${job.id}/state`).send({ state: value });
    await state(sita.client, 'closed').expect(403);

    const filled = (await state(owner.client, 'filled').expect(200)).body.data;
    expect(filled).toMatchObject({ isOpen: false, closedAs: 'filled', review: { status: 'approved' } });
    expect(await titles()).toEqual([]);
    await apply(job).expect(409);
    await state(owner.client, 'open').expect(200);
    expect(await titles()).toEqual(['Shop assistant']);
    await state((await signUpAs('admin')).client, 'closed').expect(200);

    const edited = (await owner.client.put(`${JOBS}/${job.id}`).send({ ...BODY, salaryTo: undefined })).body
      .data;
    expect(edited).toMatchObject({ salaryTo: null, review: { status: 'pending' } });
  });

  it('leaves out jobs whose last day has passed', async () => {
    const job = await live({ deadline: inDays(1) });
    await Job.updateOne({ _id: job.id }, { deadline: new Date(Date.now() - 1000) });
    expect(await titles()).toEqual([]);
    await apply(job).expect(409);
    await owner.client.patch(`${JOBS}/${job.id}/state`).send({ state: 'open' }).expect(400);
  });
});

describe('applications', () => {
  it('reach the employer once, and nobody else', async () => {
    const job = await live();
    const { body } = await apply(job, sita, { resumeUrl: 'drive.google.com/resume' }).expect(201);
    expect(body.data).toEqual({ appliedAt: expect.any(String) });
    await apply(job).expect(409);

    const list = (await owner.client.get(`${JOBS}/${job.id}/applications`).expect(200)).body.data;
    expect(list).toEqual([
      {
        id: expect.any(String),
        ...ME,
        phone: '+919876501234',
        resumeUrl: 'https://drive.google.com/resume',
        at: expect.any(String),
      },
    ]);
    await sita.client.get(`${JOBS}/${job.id}/applications`).expect(403);
    await (await signUpAs('admin')).client.get(`${JOBS}/${job.id}/applications`).expect(403);

    expect((await owner.client.get(`${JOBS}/mine`)).body.data[0].applicationCount).toBe(1);
    expect((await sita.client.get(`${JOBS}/${job.id}`)).body.data.appliedAt).toBe(body.data.appliedAt);
    const [news] = (await owner.client.get('/api/v1/notifications')).body.data;
    expect(news).toMatchObject({ type: 'application', kind: 'job', actor: { name: 'Sita Devi' } });
    expect(JSON.stringify((await sita.client.get(`${JOBS}/${job.id}`)).body)).not.toContain('9876501234');
  });

  it('are refused for one’s own job, a waiting one, and one with its own page', async () => {
    await apply(await create()).expect(404);
    await apply(await live({ title: 'Mine' }), owner).expect(400);
    const link = { title: 'Elsewhere', applyBy: 'link', applyUrl: 'https://example.com/apply' };
    await apply(await live(link)).expect(400);
    await apply(await live({ title: 'Another' }), sita, { phone: '12' }).expect(400);
  });

  it('can be taken back, and go with the job', async () => {
    const job = await live();
    await apply(job).expect(201);
    await sita.client.delete(`${JOBS}/${job.id}/applications/mine`).expect(204);
    expect(await JobApplication.countDocuments()).toBe(0);
    await apply(job).expect(201);
    await owner.client.delete(`${JOBS}/${job.id}`).expect(204);
    expect(await JobApplication.countDocuments()).toBe(0);
    expect(await Notification.countDocuments()).toBe(0);
  });
});
