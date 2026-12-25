import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { deviceName } from './deviceName.js';

const COUNTS = {
  'GET /users/me/activity': [200, { data: { posts: 12, likes: 28, saved: 7, comments: 1500 } }],
};
const number = async (label) => (await screen.findByText(label)).nextSibling;

describe('Profile', () => {
  it('shows the signed-in person and their own numbers', async () => {
    openApp('/profile', COUNTS);
    const about = within(await screen.findByRole('region', { name: 'About you' }));
    expect(about.getByText(RAVI.name)).toBeInTheDocument();
    expect(about.getByText(RAVI.email)).toBeInTheDocument();
    await waitFor(async () => expect(await number('Posts')).toHaveTextContent('12'));
    expect(await number('Likes')).toHaveTextContent('28');
    expect(await number('Comments')).toHaveTextContent('1.5');
  });

  it('shows dashes, not zeros, when the numbers do not load', async () => {
    openApp('/profile', { 'GET /users/me/activity': [500, { error: { message: 'No' } }] });
    expect(await number('Posts')).toHaveTextContent('–');
  });

  it('keeps My Account and Settings apart, and links nothing that does not exist', async () => {
    openApp('/profile', COUNTS);
    const account = within(await screen.findByRole('region', { name: 'My Account' }));
    const settings = within(screen.getByRole('region', { name: 'Settings' }));
    expect(account.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/profile/edit',
      '/profile/security',
      '/privacy',
    ]);
    expect(settings.getAllByRole('listitem')).toHaveLength(4);
    expect(settings.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/profile/permissions',
    ]);
    expect(screen.queryByRole('link', { name: /My Bookings/ })).not.toBeInTheDocument();
    expect(screen.getAllByText(/^Not yet/)).toHaveLength(2);
  });

  it('gives staff the way to the admin dashboard', async () => {
    openApp('/profile', {
      ...COUNTS,
      'GET /auth/me': [200, { data: { ...RAVI, role: 'admin', permissions: ['dashboard.view'] } }],
    });
    expect(await screen.findByRole('link', { name: /Admin Dashboard/ })).toHaveAttribute('href', '/admin');
  });

  it('hides the camera when photos cannot be uploaded', async () => {
    openApp('/profile', { ...COUNTS, 'GET /auth/options': [200, { data: { uploads: false } }] });
    await screen.findByRole('region', { name: 'About you' });
    expect(screen.queryByRole('button', { name: 'Change photo' })).not.toBeInTheDocument();
  });

  it('asks before signing out everywhere', async () => {
    const { user, sent, router } = openApp('/profile', { ...COUNTS, 'POST /auth/logout-all': [204] });
    await user.click(await screen.findByRole('button', { name: 'Sign Out on All Devices' }));
    expect(sent('POST', '/auth/logout-all')).toEqual([]);
    await user.click(screen.getByRole('button', { name: 'Yes, sign out everywhere' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(sent('POST', '/auth/logout-all')).toHaveLength(1);
  });
});

describe('deviceName', () => {
  it.each([
    [
      'Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/140.0 Mobile Safari/537.36',
      'Chrome on Android',
    ],
    [
      'Mozilla/5.0 (iPhone; CPU iPhone OS 19_0) AppleWebKit/605.1 Version/19.0 Mobile Safari/604.1',
      'Safari on iPhone',
    ],
    [
      'Mozilla/5.0 (Windows NT 10.0) AppleWebKit/537.36 Chrome/140.0 Safari/537.36 Edg/140.0',
      'Edge on Windows',
    ],
    ['curl/8.0', 'curl/8.0'],
    [null, 'Unknown device'],
  ])('%s is %s', (agent, name) => expect(deviceName(agent)).toBe(name));
});
