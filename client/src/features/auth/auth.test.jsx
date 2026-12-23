import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { openApp as open, RAVI, SIGNED_OUT } from '../../test/openApp.jsx';
import { loginPath } from './RequireAuth.jsx';
import { safeNext } from './safeNext.js';

const NONE = { data: [], meta: { page: 1, hasMore: false } };
const WRONG = [401, { error: { message: 'The email or password is not right.' } }];

async function signIn(user, password = 'correct horse') {
  await user.type(await screen.findByLabelText('Email Address'), 'ravi@example.com');
  await user.type(screen.getByLabelText('Password'), password);
  await user.click(screen.getByRole('button', { name: 'Sign In' }));
}

/** Fills in the whole register form. */
async function fillRegister(user, { confirm = 'correct horse' } = {}) {
  await user.type(await screen.findByLabelText('Full Name'), 'Ravi Teja');
  await user.type(screen.getByLabelText('Email Address'), 'ravi@example.com');
  await user.click(screen.getByRole('radio', { name: 'Male' }));
  await user.type(screen.getByLabelText('Password'), 'correct horse');
  await user.type(screen.getByLabelText('Confirm Password'), confirm);
  await user.click(screen.getByRole('checkbox', { name: 'Agree with Terms & Conditions' }));
}

describe('mandatory sign-in', () => {
  it('shows the sign-in page first, never Home, to someone not signed in', async () => {
    const { router, sent } = open('/', SIGNED_OUT);
    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.getByText('Sign in to continue to ManaTenali.')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('');
    expect(sent('GET', '/home')).toEqual([]); // Home's data was never even asked for
    expect(screen.queryByRole('navigation', { name: 'Main' })).not.toBeInTheDocument();
  });

  it.each(['/restaurants', '/offers', '/events', '/search?q=bike', '/profile', '/listings/abc'])(
    'sends %s to sign-in, remembering it',
    async (path) => {
      const { router } = open(path, SIGNED_OUT);
      await screen.findByRole('heading', { name: 'Welcome Back' });
      expect(router.state.location.pathname).toBe('/login');
      expect(new URLSearchParams(router.state.location.search).get('next')).toBe(path);
    },
  );

  it('waits for the session check instead of sending a member away', async () => {
    const { router } = open('/events', { 'GET /events?page=1': [200, NONE] });
    expect(screen.getByRole('status')).toHaveTextContent('Checking your account');
    await screen.findByRole('heading', { name: /Events/ });
    expect(router.state.location.pathname).toBe('/events');
  });

  it('signs in and opens Home', async () => {
    const { user, router, sent } = open('/', { ...SIGNED_OUT, 'POST /auth/login': [200, { data: RAVI }] });
    await signIn(user);
    await waitFor(() => expect(router.state.location.pathname).toBe('/'));
    expect(await screen.findAllByRole('navigation', { name: 'Main' })).not.toHaveLength(0);
    expect(sent('POST', '/auth/login')).toEqual([
      { email: 'ravi@example.com', password: 'correct horse', remember: true },
    ]);
  });

  it('goes back to the page that was asked for, and can forget the device', async () => {
    const { user, router, sent } = open('/activity', {
      ...SIGNED_OUT,
      'POST /auth/login': [200, { data: RAVI }],
      'GET /listings/mine?group=sale&page=1': [200, NONE],
    });
    await user.click(await screen.findByRole('checkbox', { name: 'Remember me' }));
    await signIn(user);
    expect(await screen.findByText("You aren't selling anything yet")).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/activity');
    expect(sent('POST', '/auth/login')[0].remember).toBe(false);
  });

  it('shows a wrong password as a form error and stays on sign-in', async () => {
    const { user, router } = open('/login', { ...SIGNED_OUT, 'POST /auth/login': WRONG });
    await signIn(user, 'nope');
    expect(await screen.findByRole('alert')).toHaveTextContent('The email or password is not right.');
    expect(router.state.location.pathname).toBe('/login');
  });

  it('shows and hides the password', async () => {
    const { user } = open('/login', SIGNED_OUT);
    const password = await screen.findByLabelText('Password');
    expect(password).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: 'Show password' }));
    expect(password).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: 'Hide password' }));
    expect(password).toHaveAttribute('type', 'password');
  });

  it('sends a member who opens sign-in to Home', async () => {
    const { router } = open('/login', { 'GET /auth/me': [200, { data: RAVI }] });
    await screen.findAllByRole('navigation', { name: 'Main' });
    expect(router.state.location.pathname).toBe('/');
  });

  it('links to sign-up, keeping where to go next, and to the password help', async () => {
    const { user, router } = open('/login?next=%2Foffers', SIGNED_OUT);
    await user.click(await screen.findByRole('link', { name: 'Create a New Account' }));
    expect(router.state.location.pathname).toBe('/signup');
    expect(router.state.location.search).toBe('?next=%2Foffers');
    await user.click(await screen.findByRole('link', { name: 'Sign In' }));
    await user.click(await screen.findByRole('link', { name: 'Forgot Password?' }));
    expect(await screen.findByRole('heading', { name: 'Forgot your password?' })).toBeInTheDocument();
  });

  it('keeps the password pages open to everyone', async () => {
    open('/reset-password', SIGNED_OUT);
    expect(await screen.findByRole('heading', { name: 'Forgot your password?' })).toBeInTheDocument();
  });

  it('ties a sign-up problem to its field', async () => {
    const details = [{ field: 'email', message: 'This email already has an account.' }];
    const { user } = open('/signup', {
      ...SIGNED_OUT,
      'POST /auth/register': [409, { error: { message: 'x', details } }],
    });
    await fillRegister(user);
    await user.click(screen.getByRole('button', { name: 'Register Now' }));
    const email = screen.getByLabelText('Email Address');
    await waitFor(() => expect(email).toBeInvalid());
    expect(email).toHaveAccessibleDescription('This email already has an account.');
    expect(email).toHaveFocus();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('points out what is missing before asking the server, until it is corrected', async () => {
    const { user, sent } = open('/signup', SIGNED_OUT);
    await user.click(await screen.findByRole('button', { name: 'Register Now' }));
    const [name, email, password, confirm] = [
      'Full Name',
      'Email Address',
      'Password',
      'Confirm Password',
    ].map((label) => screen.getByLabelText(label));
    expect(name).toHaveFocus();
    expect(name).toHaveAccessibleDescription('Enter your name');
    expect(email).toHaveAccessibleDescription('Enter your email');
    expect(confirm).toHaveAccessibleDescription('Enter the password again');
    expect(screen.getByRole('group', { name: 'Gender' })).toHaveAccessibleDescription('Choose one');
    expect(screen.getByRole('checkbox', { name: /^Agree with/ })).toBeInvalid();
    expect(password).toHaveAccessibleDescription('Use at least 8 characters');
    expect(sent('POST', '/auth/register')).toEqual([]);
    await user.type(password, 'correct horse');
    expect(password).toBeValid();
    expect(password).toHaveAccessibleDescription('At least 8 characters: done');
    expect(email).toBeInvalid();
  });

  it('shows that signing in is under way, and cannot be pressed twice', async () => {
    const { user } = open('/login', { ...SIGNED_OUT, 'POST /auth/login': WRONG });
    const answer = fetch.getMockImplementation();
    let release;
    fetch.mockImplementation(async (url, init) => {
      if (url.endsWith('/auth/login')) await new Promise((resolve) => (release = resolve));
      return answer(url, init);
    });
    await signIn(user);
    expect(await screen.findByRole('button', { name: 'Signing in…' })).toBeDisabled();
    release();
    expect(await screen.findByRole('button', { name: 'Sign In' })).toBeEnabled();
  });

  it('creates an account and opens Home', async () => {
    const { user, router, sent } = open('/signup', {
      ...SIGNED_OUT,
      'POST /auth/register': [201, { data: RAVI }],
    });
    await fillRegister(user);
    await user.click(screen.getByRole('button', { name: 'Register Now' }));
    await screen.findAllByRole('navigation', { name: 'Main' });
    expect(router.state.location.pathname).toBe('/');
    expect(sent('POST', '/auth/register')).toEqual([
      {
        name: 'Ravi Teja',
        email: 'ravi@example.com',
        gender: 'male',
        password: 'correct horse',
      },
    ]);
  });

  it('asks for the same password twice', async () => {
    const { user, sent } = open('/signup', SIGNED_OUT);
    await fillRegister(user, { confirm: 'correct house' });
    await user.click(screen.getByRole('button', { name: 'Register Now' }));
    const confirm = screen.getByLabelText('Confirm Password');
    expect(confirm).toHaveAccessibleDescription('The passwords are not the same');
    expect(confirm).toHaveFocus();
    expect(sent('POST', '/auth/register')).toEqual([]);
  });

  it('opens the terms over the form, keeping what was typed', async () => {
    const { user } = open('/signup', SIGNED_OUT);
    await user.type(await screen.findByLabelText('Full Name'), 'Ravi');
    await user.click(screen.getByRole('button', { name: 'Terms & Conditions' }));
    const terms = await screen.findByRole('dialog', { name: 'Terms & Conditions' });
    await user.click(within(terms).getAllByRole('button', { name: 'Close' })[0]);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Full Name')).toHaveValue('Ravi');
  });

  it('asks for no mobile number', async () => {
    const { router } = open('/login', SIGNED_OUT);
    await screen.findByLabelText('Email Address');
    expect(screen.queryByText(/mobile/i)).not.toBeInTheDocument();
    await router.navigate('/signup');
    await screen.findByLabelText('Full Name');
    expect(screen.queryByLabelText(/mobile/i)).not.toBeInTheDocument();
  });

  it('sends a reset link, and says the same whoever asks', async () => {
    const { user, sent } = open('/forgot-password', {
      ...SIGNED_OUT,
      'POST /auth/forgot-password': [202, { data: { sent: true } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Send Reset Link' }));
    expect(screen.getByLabelText('Email Address')).toHaveAccessibleDescription('Enter your email');
    await user.type(screen.getByLabelText('Email Address'), 'ravi@example.com{Enter}');
    expect(await screen.findByRole('status')).toHaveTextContent(
      'If ravi@example.com has a ManaTenali account',
    );
    expect(sent('POST', '/auth/forgot-password')).toEqual([{ email: 'ravi@example.com' }]);
  });

  it('says so when the server cannot send email', async () => {
    open('/forgot-password', {
      ...SIGNED_OUT,
      'GET /auth/options': [200, { data: { googleClientId: null, passwordReset: false } }],
    });
    expect(await screen.findByText(/can't send password reset emails right now/)).toBeInTheDocument();
    expect(screen.queryByLabelText('Email Address')).not.toBeInTheDocument();
  });

  it('sets a new password from the emailed link', async () => {
    let answer = [400, { error: { message: 'This link has expired or was already used.' } }];
    const { user, router, sent } = open('/reset-password#token=abc', {
      ...SIGNED_OUT,
      'POST /auth/reset-password': () => answer,
    });
    await user.type(await screen.findByLabelText('New Password'), 'brand new horse');
    await user.type(screen.getByLabelText('Confirm Password'), 'brand new horse');
    await user.click(screen.getByRole('button', { name: 'Save New Password' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('expired');
    expect(screen.getByRole('link', { name: 'Send a new link' })).toHaveAttribute('href', '/forgot-password');
    answer = [204];
    await user.click(screen.getByRole('button', { name: 'Save New Password' }));
    await user.click(await screen.findByRole('link', { name: 'Sign In' }));
    expect(router.state.location.pathname).toBe('/login');
    expect(sent('POST', '/auth/reset-password')[1]).toEqual({ token: 'abc', password: 'brand new horse' });
  });

  it.each([
    ['/activity', '/activity'],
    [null, '/'],
    ['https://evil.example', '/'],
    ['//evil.example', '/'],
    ['/\\evil.example', '/'],
  ])('after sign-in, next=%s leads to %s', (next, to) => expect(safeNext(next)).toBe(to));

  it.each([
    [{ pathname: '/', search: '', hash: '' }, '/login'],
    [
      { pathname: '/events', search: '?when=week', hash: '#top' },
      '/login?next=%2Fevents%3Fwhen%3Dweek%23top',
    ],
  ])('remembers %o as %s', (location, to) => expect(loginPath(location)).toBe(to));
});

describe('profile', () => {
  it('saves details, and Home follows the new locality', async () => {
    const { user, router, sent } = open('/profile/edit', {
      'PATCH /users/me': (init) => [200, { data: { ...RAVI, ...JSON.parse(init.body) } }],
    });
    const name = await screen.findByLabelText('Your name');
    await user.clear(name);
    await user.type(name, 'Ravi K');
    await user.selectOptions(screen.getByLabelText('Your locality'), 'Kothapet');
    await user.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('Saved')).toBeInTheDocument();
    expect(sent('PATCH', '/users/me')).toEqual([{ name: 'Ravi K', locality: 'Kothapet' }]);
    await act(() => router.navigate('/'));
    expect(await screen.findByText('Kothapet, Tenali')).toBeInTheDocument();
  });

  it('signs out to the sign-in page, and Back cannot show the profile again', async () => {
    const { user, router } = open('/', { 'POST /auth/logout': [204] });
    await screen.findAllByRole('navigation', { name: 'Main' });
    await router.navigate('/profile');
    await user.click(await screen.findByRole('button', { name: 'Sign Out' }));
    await user.click(screen.getByRole('button', { name: 'Yes, sign out' }));
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.pathname).toBe('/login');
    expect(router.state.location.search).toBe('');

    await router.navigate(-1); // Back, to the page before the profile
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
    expect(await screen.findByRole('heading', { name: 'Welcome Back' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Sign Out' })).not.toBeInTheDocument();
  });

  it('asks the server again when Back restores a page from the browser cache', async () => {
    let me = RAVI;
    const { router } = open('/', { 'GET /auth/me': () => [200, { data: me }] });
    await screen.findAllByRole('navigation', { name: 'Main' });
    me = null; // signed out in the meantime, on another page
    window.dispatchEvent(Object.assign(new Event('pageshow'), { persisted: true }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/login'));
  });

  it('goes to sign-in when the session has ended', async () => {
    const { user, router } = open('/profile/edit', {
      'PATCH /users/me': [401, { error: { message: 'Please sign in to continue.' } }],
    });
    await user.click(await screen.findByRole('button', { name: 'Save' }));
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.search).toBe('?next=%2Fprofile%2Fedit');
  });

  it('goes to sign-in when the session expires while reading a page', async () => {
    const { router } = open('/events', {
      'GET /events?page=1': [401, { error: { message: 'Please sign in to continue.' } }],
    });
    await screen.findByRole('heading', { name: 'Welcome Back' });
    expect(router.state.location.search).toBe('?next=%2Fevents');
  });

  it('refuses a file that is not a photo before uploading', async () => {
    const { sent } = open('/profile/edit');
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
