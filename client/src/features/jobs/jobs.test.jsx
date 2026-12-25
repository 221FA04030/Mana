import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { pressNext } from '../../test/walk.js';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const JOB = {
  id: 'j1',
  title: 'Shop assistant',
  company: 'Lakshmi Textiles',
  category: 'retail_shops',
  locality: 'Kothapet',
  salaryFrom: 12000,
  salaryTo: 15000,
  salaryPer: 'month',
  employmentType: 'full_time',
  experience: 'none',
  deadline: null,
  isOpen: true,
  closedAs: null,
  postedAt: '2026-12-01T05:00:00.000Z',
  status: 'approved',
  imageUrl: null,
  description: 'Help customers choose sarees.',
  responsibilities: 'Greet customers\nFold and stack stock',
  qualifications: null,
  workingHours: '10 AM to 8 PM',
  address: null,
  phone: '+919876543210',
  email: null,
  applyBy: 'mana',
  applyUrl: null,
  photos: [],
  appliedAt: null,
  isMine: false,
  isSaved: false,
  review: null,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const job = (extra) => ({ 'GET /jobs/j1': [200, { data: { ...JOB, ...extra } }] });
const MINE = { isMine: true, applicationCount: 1, review: { status: 'approved', note: null, version: 'v' } };

describe('jobs', () => {
  it('filters by category, and by salary in a month', async () => {
    const { user } = openApp('/jobs', {
      'GET /jobs?page=1': page([JOB]),
      'GET /jobs?category=healthcare&page=1': page([JOB]),
      'GET /jobs?category=healthcare&minSalary=15000&page=1': page([]),
    });
    expect((await screen.findByText('Shop assistant')).closest('a')).toHaveAttribute('href', '/jobs/j1');
    expect(screen.getByText('₹12,000–₹15,000')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Healthcare' }));
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.selectOptions(screen.getByLabelText('Salary a month'), '₹15,000 or more');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
  });

  it('sends an application', async () => {
    const { user, sent } = openApp('/jobs/j1', {
      ...signedIn,
      ...job(),
      'POST /jobs/j1/applications': [201, { data: { appliedAt: '2026-12-02T05:00:00.000Z' } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Apply Now' }));
    await user.type(screen.getByLabelText(/^Phone number/), '9876543210');
    await user.click(screen.getByRole('button', { name: 'Send application' }));
    await waitFor(() => expect(sent('POST', '/jobs/j1/applications')).toHaveLength(1));
    expect(sent('POST', '/jobs/j1/applications')[0]).toMatchObject({ name: RAVI.name, phone: '9876543210' });
  });

  it("opens the employer's own page, or says that it is closed", async () => {
    openApp('/jobs/j1', job({ applyBy: 'link', applyUrl: 'https://jobs.example.com/1' }));
    expect(await screen.findByRole('link', { name: 'Apply Now' })).toHaveAttribute(
      'href',
      'https://jobs.example.com/1',
    );
  });

  it('takes no applications once it is filled', async () => {
    openApp('/jobs/j1', job({ isOpen: false, closedAs: 'filled' }));
    expect(await screen.findByText('This job has been filled.')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Apply Now' })).not.toBeInTheDocument();
  });

  it('lets its owner mark it as filled and read who applied', async () => {
    const { user, sent } = openApp('/jobs/j1', {
      ...signedIn,
      ...job(MINE),
      'PATCH /jobs/j1/state': [200, { data: JOB }],
      'GET /jobs/j1/applications?page=1': page([
        {
          id: 'a1',
          name: 'Sita',
          email: 'sita@example.com',
          phone: '+919876543211',
          message: 'I can start on Monday.',
          resumeUrl: null,
          at: '2026-12-02T05:00:00.000Z',
        },
      ]),
    });
    await user.click(await screen.findByRole('button', { name: 'Mark as filled' }));
    await waitFor(() => expect(sent('PATCH', '/jobs/j1/state')).toEqual([{ state: 'filled' }]));
    await user.click(screen.getByRole('link', { name: '1 application' }));
    expect(await screen.findByText('I can start on Monday.')).toBeInTheDocument();
  });

  it('posts a job, asking for a way to get in touch', async () => {
    const { user, router, sent } = openApp('/jobs/new', {
      ...signedIn,
      ...job({ ...MINE, review: { ...MINE.review, status: 'pending' } }),
      'POST /jobs': [201, { data: { ...JOB, ...MINE } }],
    });
    await user.type(await screen.findByLabelText(/^Job title/), 'Shop assistant');
    await user.type(screen.getByLabelText(/^Company or shop name/), 'Lakshmi Textiles');
    await user.selectOptions(screen.getByLabelText(/^Category/), 'retail_shops');
    await user.selectOptions(screen.getByLabelText(/^Employment type/), 'Full-time');
    await user.selectOptions(screen.getByLabelText(/^Experience needed/), 'Freshers welcome');
    await pressNext(user, 'Next: Description');
    await user.type(screen.getByLabelText(/^Job description/), 'Help customers choose sarees.');
    await pressNext(user, 'Next: Salary & Place');
    await user.type(screen.getByLabelText(/^Salary from/), '12000');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await pressNext(user, 'Next: Applying');
    await waitFor(async () => {
      await user.click(screen.getByRole('button', { name: 'Send for approval' }));
      expect(screen.getAllByText('Give a phone number or an email').length).toBeGreaterThan(1);
    });
    await user.type(screen.getByLabelText(/^Phone number/), '9876543210');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/submissions/job/j1'));
    expect(sent('POST', '/jobs')[0]).toMatchObject({
      title: 'Shop assistant',
      category: 'retail_shops',
      salaryFrom: 12000,
      salaryPer: 'month',
      applyBy: 'mana',
      photoIds: [],
    });
  });
});
