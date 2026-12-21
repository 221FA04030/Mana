import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { Providers } from '../../app/Providers.jsx';
import { routes } from '../../app/routes.jsx';
import { safeNext } from './safeNext.js';

const RAVI = {
  id: '1',
  name: 'Ravi Teja',
  email: 'ravi@example.com',
  role: 'user',
  locality: null,
  avatarUrl: null,
};

/** A small stand-in API: `answers` maps "METHOD /path" to [status, body] or a function returning it. */
function open(path, answers = {}) {
  const all = {
    'GET /auth/me': [200, { data: null }],
    'GET /auth/options': [200, { data: { googleClientId: null, uploads: true } }],
    'GET /home': [200, { data: {} }],
    ...answers,
  };
  const fetchMock = vi.fn(async (url, init) => {
    const key = `${init.method ?? 'GET'} ${url.replace('/api/v1', '')}`;
    const answer = all[key];
    if (!answer) throw new Error(`Unexpected ${key}`);
    const [status, body] = typeof answer === 'function' ? answer(init) : answer;
    return new Response(status === 204 ? null : JSON.stringify(body), { status });
  });
  vi.stubGlobal('fetch', fetchMock);
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  const sent = (method, to) =>
    fetchMock.mock.calls
      .filter(([url, init]) => init.method === method && url === `/api/v1${to}`)
      .map(([, i]) => i.body && JSON.parse(i.body));
  return { router, user: userEvent.setup(), sent };
}

describe('signing in', () => {
  it('goes from a private page to sign-in and back', async () => {
    const { user, router, sent } = open('/activity', { 'POST /auth/login': [200, { data: RAVI }] });
    await user.click(await screen.findByRole('link', { name: 'Sign in' }));
    await user.type(screen.getByLabelText('Email'), 'ravi@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText('Nothing here yet')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/activity');
    expect(sent('POST', '/auth/login')).toEqual([{ email: 'ravi@example.com', password: 'correct horse' }]);
  });

  it('shows a wrong password as a form error', async () => {
    const { user } = open('/login', {
      'POST /auth/login': [401, { error: { message: 'The email or password is not right.' } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Sign in' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is not right.');
  });

  it('ties a sign-up problem to its field', async () => {
    const details = [{ field: 'password', message: 'Use at least 8 characters' }];
    const { user } = open('/signup', { 'POST /auth/register': [400, { error: { message: 'x', details } }] });
    await user.click(await screen.findByRole('button', { name: 'Create account' }));
    await waitFor(() => expect(screen.getByLabelText('Password')).toBeInvalid());
    expect(screen.getByLabelText('Password')).toHaveAccessibleDescription('Use at least 8 characters');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it.each([
    ['/activity', '/activity'],
    [null, '/profile'],
    ['https://evil.example', '/profile'],
    ['//evil.example', '/profile'],
    ['/\\evil.example', '/profile'],
  ])('after sign-in, next=%s leads to %s', (next, to) => expect(safeNext(next)).toBe(to));
});

describe('profile', () => {
  const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };

  it('saves details, and Home follows the new locality', async () => {
    const { user, sent } = open('/profile', {
      ...signedIn,
      'PATCH /users/me': (init) => [200, { data: { ...RAVI, ...JSON.parse(init.body) } }],
    });
    const name = await screen.findByLabelText('Your name');
    await user.clear(name);
    await user.type(name, 'Ravi K');
    await user.selectOptions(screen.getByLabelText('Your locality'), 'Kothapet');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(sent('PATCH', '/users/me')).toEqual([{ name: 'Ravi K', locality: 'Kothapet' }]);
    expect(screen.getByText('Kothapet · Tenali, AP')).toBeInTheDocument();
  });

  it('signs out', async () => {
    const { user } = open('/profile', { ...signedIn, 'POST /auth/logout': [204] });
    await user.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByText("You're not signed in")).toBeInTheDocument();
  });

  it('shows the signed-out page when the session has ended', async () => {
    const { user } = open('/profile', {
      ...signedIn,
      'PATCH /users/me': [401, { error: { message: 'Please sign in to continue.' } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Save' }));
    expect(await screen.findByText("You're not signed in")).toBeInTheDocument();
  });

  it('refuses a file that is not a photo before uploading', async () => {
    const { sent } = open('/profile', signedIn);
    await screen.findByRole('button', { name: 'Change photo' });
    const noFilter = userEvent.setup({ applyAccept: false });
    await noFilter.upload(
      screen.getByLabelText('Profile photo'),
      new File(['x'], 'notes.txt', { type: 'text/plain' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent('Choose a photo.');
    expect(sent('POST', '/uploads/sign')).toEqual([]);
  });
});
