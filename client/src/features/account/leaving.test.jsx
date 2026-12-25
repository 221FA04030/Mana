import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, SIGNED_OUT } from '../../test/openApp.jsx';

const KIRAN = { id: '2', name: 'Kiran', avatarUrl: null, locality: null, joinedAt: '2026-01-05T00:00:00Z' };
const EMPTY = [200, { data: [], meta: { page: 1, hasMore: false } }];
const SECURITY = { 'GET /users/blocked': [200, { data: [] }] };

describe('deleting the account', () => {
  it('asks for the password, says when it is wrong, then ends at the sign-in page', async () => {
    let isRight = false;
    const { user, sent, router } = openApp('/profile/security', {
      ...SECURITY,
      'DELETE /users/me': () =>
        isRight
          ? [204]
          : [
              400,
              {
                error: {
                  message: 'No',
                  details: [{ field: 'password', message: 'That is not your password.' }],
                },
              },
            ],
    });
    await user.click(await screen.findByRole('button', { name: 'Delete my account' }));
    const dialog = within(screen.getByRole('dialog', { name: 'Delete your account?' }));
    expect(sent('DELETE', '/users/me')).toEqual([]);
    await user.type(dialog.getByLabelText('Password'), 'wrong one');
    await user.click(dialog.getByRole('button', { name: 'Yes, delete my account' }));
    expect(await dialog.findByText('That is not your password.')).toBeInTheDocument();
    isRight = true;
    await user.click(dialog.getByRole('button', { name: 'Yes, delete my account' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sent('DELETE', '/users/me')).toHaveLength(2);
  });
});

describe('blocking', () => {
  it('asks first on someone’s page, and offers the way back', async () => {
    let isBlocked = false;
    const { user, sent } = openApp('/people/2', {
      'GET /users/2': () => [200, { data: { ...KIRAN, isBlocked } }],
      'GET /listings?owner=2&page=1': EMPTY,
      'GET /posts?author=2&page=1': EMPTY,
      'GET /saved?page=1': EMPTY,
      'PUT /users/2/block': () => {
        isBlocked = true;
        return [204];
      },
    });
    await user.click(await screen.findByRole('button', { name: 'Block' }));
    expect(sent('PUT', '/users/2/block')).toHaveLength(0);
    await user.click(screen.getByRole('button', { name: 'Yes, block' }));
    expect(await screen.findByRole('button', { name: 'Unblock' })).toBeInTheDocument();
  });

  it('lists who is blocked under Account & Security', async () => {
    const { user, sent } = openApp('/profile/security', {
      'GET /users/blocked': [200, { data: [KIRAN] }],
      'DELETE /users/2/block': [204],
    });
    const panel = within(await screen.findByRole('region', { name: 'Blocked people' }));
    expect(await panel.findByText('Kiran')).toBeInTheDocument();
    await user.click(panel.getByRole('button', { name: 'Unblock' }));
    await waitFor(() => expect(sent('DELETE', '/users/2/block')).toHaveLength(1));
  });
});

describe('the pages everyone may read', () => {
  it.each([
    ['/privacy', 'Privacy Policy'],
    ['/terms', 'Terms & Conditions'],
    ['/delete-account', 'Delete your ManaTenali account'],
  ])('%s opens without signing in', async (path, title) => {
    const { router } = openApp(path, SIGNED_OUT);
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
    expect(router.state.location.pathname).toBe(path);
    expect(screen.queryByRole('heading', { name: 'Contact' })).not.toBeInTheDocument();
  });

  it('shows the address to write to once the server has one', async () => {
    openApp('/privacy', {
      ...SIGNED_OUT,
      'GET /auth/options': [200, { data: { supportEmail: 'help@example.com' } }],
    });
    expect(await screen.findByRole('link', { name: 'help@example.com' })).toHaveAttribute(
      'href',
      'mailto:help@example.com',
    );
  });
});
