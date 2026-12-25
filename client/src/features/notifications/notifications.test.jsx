import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI, SIGNED_OUT } from '../../test/openApp.jsx';

const AT = new Date().toISOString();
const EVENT = {
  id: 'n1',
  type: 'event',
  kind: 'event',
  targetId: 'e1',
  reason: 'new',
  title: 'Village fair',
  message: 'Town hall',
  priority: 'normal',
  startsAt: null,
  canOpen: true,
  at: AT,
  isNew: true,
};
const GONE = { ...EVENT, id: 'n2', targetId: 'e2', title: null, message: null, canOpen: false, isNew: false };
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const list = (...data) => ({
  'GET /notifications?page=1': [200, { data, meta: { page: 1, hasMore: false } }],
});

describe('notifications', () => {
  it('are counted in the header, and stay new until they are read', async () => {
    const { sent, user } = openApp('/', {
      ...signedIn,
      ...list(EVENT, GONE),
      'GET /notifications/unread': [200, { data: { count: 1 } }],
      'POST /notifications/n1/read': [204],
    });
    await user.click(await screen.findByRole('link', { name: 'Notifications, 1 new' }));
    expect(await screen.findByRole('link', { name: /Village fair/ })).toHaveAttribute('href', '/events/e1');
    expect(screen.getByText('This is not available right now').closest('a')).toBeNull();
    expect(sent('POST', '/notifications/n1/read')).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Mark “Village fair” as read' }));
    await waitFor(() => expect(sent('POST', '/notifications/n1/read')).toHaveLength(1));
  });

  it('are all read at once, and cleared only after asking', async () => {
    const { sent, user } = openApp('/notifications', {
      ...signedIn,
      ...list(EVENT),
      'POST /notifications/read': [204],
      'POST /notifications/clear': [204],
    });
    await user.click(await screen.findByRole('button', { name: 'Mark all as read' }));
    await waitFor(() => expect(sent('POST', '/notifications/read')).toEqual([{ until: AT }]));
    await user.click(screen.getByRole('button', { name: 'Clear history' }));
    expect(sent('POST', '/notifications/clear')).toEqual([]);
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Yes, clear' }));
    await waitFor(() => expect(sent('POST', '/notifications/clear')).toEqual([{ until: AT }]));
  });

  it('can be switched off by kind, and say when push messages are not possible', async () => {
    const data = {
      events: true,
      offers: true,
      promotions: true,
      pushEnabled: false,
      hasPush: false,
      pushSetup: null,
    };
    const { sent, user } = openApp('/profile/permissions', {
      ...signedIn,
      'GET /notifications/preferences': [200, { data }],
      'PATCH /notifications/preferences': [200, { data: { ...data, offers: false } }],
    });
    await user.click(await screen.findByRole('switch', { name: /^Offer Notifications/ }));
    await waitFor(() => expect(sent('PATCH', '/notifications/preferences')).toEqual([{ offers: false }]));
    expect(screen.getByRole('switch', { name: /^Push Notifications/ })).toBeDisabled();
    expect(screen.getByText('Push notifications are not available yet.')).toBeInTheDocument();
  });

  it('asks signed-out people to sign in', async () => {
    const { router } = openApp('/notifications', SIGNED_OUT);
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.search).toBe('?next=%2Fnotifications');
  });
});
