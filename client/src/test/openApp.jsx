import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { vi } from 'vitest';
import { Providers } from '../app/Providers.jsx';
import { routes } from '../app/routes.jsx';

export const RAVI = {
  id: '1',
  name: 'Ravi Teja',
  email: 'ravi@example.com',
  role: 'user',
  locality: null,
  avatarUrl: null,
};

/** For a test about someone not signed in: `openApp(path, { ...SIGNED_OUT, ... })`. */
export const SIGNED_OUT = { 'GET /auth/me': [200, { data: null }] };

/**
 * A small stand-in API: `answers` maps "METHOD /path" to [status, body] or a function returning it.
 * Only members see Mana Tenali, so the person is signed in (as RAVI) unless the answers say otherwise.
 */
export function openApp(path, answers = {}) {
  const all = {
    'GET /auth/me': [200, { data: RAVI }],
    'GET /auth/options': [200, { data: { googleClientId: null, uploads: true, sample: false } }],
    'GET /home': [200, { data: {} }],
    'GET /hero': [200, { data: [] }],
    'GET /users/me/activity': [200, { data: { posts: 0, likes: 0, saved: 0, comments: 0 } }],
    'GET /auth/sessions': [200, { data: [] }],
    'GET /notifications/unread': [200, { data: { count: 0 } }],
    'GET /moderation/summary': [200, { data: { reported: 0, waiting: 0 } }],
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
