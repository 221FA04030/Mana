import { act, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI, SIGNED_OUT } from '../../test/openApp.jsx';

const AT = new Date().toISOString();
const LIKE = {
  id: 'n1',
  type: 'like',
  kind: 'post',
  targetId: 'p1',
  targetName: 'Hello Tenali',
  canOpen: true,
  actor: { id: 'u2', name: 'Kiran K', avatarUrl: null },
  others: 1,
  outcome: null,
  note: null,
  at: AT,
  isNew: true,
};
const HIDDEN = {
  ...LIKE,
  id: 'n2',
  type: 'decision',
  canOpen: false,
  actor: null,
  others: 0,
  outcome: 'hidden',
  note: 'This is a scam',
  isNew: false,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const list = (...data) => ({
  'GET /notifications?page=1': [200, { data, meta: { page: 1, hasMore: false } }],
});

describe('notifications', () => {
  it('counts news in the header, and clears the count once it has been shown', async () => {
    let count = 1;
    const { sent, user, router } = openApp('/', {
      ...signedIn,
      ...list(LIKE, HIDDEN),
      'GET /notifications/unread': () => [200, { data: { count } }],
      'POST /notifications/read': () => {
        count = 0;
        return [204];
      },
    });
    await user.click(await screen.findByRole('link', { name: 'Notifications, 1 new' }));
    const news = await screen.findByText('Kiran K and 1 other liked your post');
    expect(news.closest('a')).toHaveAttribute('href', '/posts/p1');
    await waitFor(() => expect(sent('POST', '/notifications/read')).toEqual([{ until: AT }]));
    expect(news).toHaveTextContent('New:'); // still marked while it is being read
    await act(() => router.navigate('/'));
    expect(await screen.findByRole('link', { name: 'Notifications' })).toBeInTheDocument();
  });

  it('gives the reason for a hidden post without linking to a page that is gone', async () => {
    const { sent } = openApp('/notifications', { ...signedIn, ...list(HIDDEN) });
    const news = await screen.findByText('Your post was hidden by an admin');
    expect(news.closest('a')).toBeNull();
    expect(screen.getByText('Reason: This is a scam')).toBeInTheDocument();
    expect(sent('POST', '/notifications/read')).toEqual([]);
  });

  it('asks signed-out people to sign in', async () => {
    const { router } = openApp('/notifications', SIGNED_OUT);
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.search).toBe('?next=%2Fnotifications');
  });
});
