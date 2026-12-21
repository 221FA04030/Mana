import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openApp as open, RAVI } from '../../test/openApp.jsx';
import { safeNext } from './safeNext.js';

const NONE = { data: [], meta: { page: 1, hasMore: false } };

describe('signing in', () => {
  it('goes from a private page to sign-in and back', async () => {
    const { user, router, sent } = open('/activity', {
      'POST /auth/login': [200, { data: RAVI }],
      'GET /listings/mine?page=1': [200, NONE],
    });
    await user.click(await screen.findByRole('link', { name: 'Sign in' }));
    await user.type(screen.getByLabelText('Email'), 'ravi@example.com');
    await user.type(screen.getByLabelText('Password'), 'correct horse');
    await user.click(screen.getByRole('button', { name: 'Sign in' }));
    expect(await screen.findByText("You haven't listed anything yet")).toBeInTheDocument();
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
