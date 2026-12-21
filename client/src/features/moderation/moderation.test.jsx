import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

const as = (role) => ({ 'GET /auth/me': [200, { data: { ...RAVI, role } }] });
const POST = {
  id: 'p1',
  author: { id: 'u2', name: 'Kiran', avatarUrl: null },
  text: 'Free money',
  createdAt: new Date().toISOString(),
  photos: [],
  likeCount: 0,
  commentCount: 0,
  likedByMe: false,
  canDelete: true,
};
const REPORTED = {
  id: 'p1',
  kind: 'post',
  count: 2,
  since: POST.createdAt,
  reports: [{ reason: 'scam', note: 'Asks for a deposit' }, { reason: 'spam' }],
  card: POST,
  isHidden: false,
};
const page = (...data) => [200, { data, meta: { page: 1, hasMore: false } }];

describe('reports', () => {
  it('shows what people said, and hides with a reason', async () => {
    let rows = [REPORTED];
    const { user, sent } = openApp('/reports', {
      ...as('admin'),
      'GET /moderation/summary': [200, { data: { reported: 1, waiting: 3 } }],
      'GET /moderation/reports?page=1': () => page(...rows),
      'POST /moderation/post/p1/hide': () => {
        rows = [];
        return [204];
      },
    });
    expect((await screen.findByText('Free money')).closest('a')).toHaveAttribute('href', '/posts/p1');
    expect(screen.getByText(/2 reports about a post/)).toBeInTheDocument();
    expect(screen.getByText(/Asks for a deposit/)).toBeInTheDocument();
    expect(await screen.findByRole('link', { name: 'Approvals (3)' })).toHaveAttribute('href', '/review');
    await user.click(screen.getByRole('button', { name: 'Hide it' }));
    await user.type(screen.getByLabelText('Reason for the owner'), 'This is a scam');
    await user.click(screen.getByRole('button', { name: 'Hide it' }));
    expect(await screen.findByText('Nothing has been reported')).toBeInTheDocument();
    expect(sent('POST', '/moderation/post/p1/hide')).toEqual([{ note: 'This is a scam' }]);
  });

  it('is only for admins', async () => {
    openApp('/reports', as('user'));
    expect(await screen.findByText('This page is for admins')).toBeInTheDocument();
  });
});

describe('a hidden post', () => {
  it('lets an admin bring it back, without likes or comments meanwhile', async () => {
    const { user, sent } = openApp('/posts/p1', {
      ...as('admin'),
      'GET /posts/p1': [200, { data: { ...POST, isHidden: true } }],
      'POST /moderation/post/p1/restore': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Bring it back' }));
    await waitFor(() => expect(sent('POST', '/moderation/post/p1/restore')).toHaveLength(1));
    expect(screen.queryByRole('button', { name: /^Like/ })).not.toBeInTheDocument();
  });
});
