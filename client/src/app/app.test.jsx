import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { sampleHome } from '../test/homeFixture.js';
import { MODULES } from '../config/modules.js';
import { Providers } from './Providers.jsx';
import { routes } from './routes.jsx';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const homeIs = (data) => vi.fn(async () => json({ data }));
const NONE = { data: [], meta: { page: 1, hasMore: false } };

const MEMBER = { id: '1', name: 'Ravi Teja', role: 'user', locality: null, avatarUrl: null };

/** `fetchMock` answers GET /home; everyone here is a signed-in member who has nothing to read. */
function open(path, fetchMock, options = null) {
  vi.stubGlobal('fetch', async (url, init) => {
    if (url.startsWith('/api/v1/home')) return fetchMock(url, init);
    if (/v1\/(posts|events)/.test(url)) return json(NONE);
    if (url.endsWith('/auth/me')) return json({ data: MEMBER });
    if (url.endsWith('/notifications/unread')) return json({ data: { count: 0 } });
    return json({ data: url.endsWith('/auth/options') ? options : null });
  });
  const router = createMemoryRouter(routes, { initialEntries: [path] });
  render(
    <Providers>
      <RouterProvider router={router} />
    </Providers>,
  );
  return { router, user: userEvent.setup(), fetchMock };
}

describe('Home', () => {
  it('shows the sections in order, with real API data', async () => {
    open('/', homeIs(sampleHome()));
    await screen.findByText('Royal Enfield 350');
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Featured in Tenali',
      'Shops and services near you',
      'Local favourites',
      'Offers around you',
      "What's happening",
      'Latest from Tenali',
      'Explore more',
    ]);
    expect(screen.getByText('₹1,45,000')).toBeInTheDocument();
    expect(screen.getByText('Sponsored')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call Srinivas Electricals' })).toHaveAttribute(
      'href',
      'tel:+910000000000',
    );
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('says so when a section is empty, and still opens its page', async () => {
    const { user, router } = open('/', homeIs({}));
    expect(await screen.findByText(/No shops or services are listed yet/)).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Events' }));
    expect(router.state.location.pathname).toBe('/events');
  });

  it('has a page for every category', async () => {
    const paths = MODULES.map(({ path }) => path);
    expect(new Set(paths).size).toBe(MODULES.length);
    for (const path of paths) expect(matchRoutes(routes, path).at(-1).route.path, path).toBe(path.slice(1));
  });

  it('labels sample data', async () => {
    open('/', homeIs(sampleHome()), { uploads: false, sample: true });
    expect(await screen.findByRole('note')).toHaveTextContent('sample data');
  });

  it('offers a retry when loading fails, and recovers', async () => {
    const fetchMock = vi.fn(async () => json({ error: { message: 'Not found' } }, 404));
    const { user } = open('/', fetchMock);
    expect(await screen.findByRole('alert')).toHaveTextContent("Local listings didn't load");
    expect(screen.getByRole('link', { name: 'Hotels' })).toBeInTheDocument();
    fetchMock.mockImplementation(homeIs(sampleHome()));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Royal Enfield 350')).toBeInTheDocument();
  });

  it('links every post and listing, and each section with a page, to that page', async () => {
    open('/', homeIs(sampleHome()));
    const listing = (await screen.findByText('Royal Enfield 350')).closest('a');
    expect(listing).toHaveAttribute('href', '/listings/m1');
    expect(screen.getByRole('link', { name: /^Fresh Kolakaluru/ })).toHaveAttribute('href', '/posts/p1');
    const seeAll = [
      '/community',
      '/marketplace',
      '/bikes',
      '/cars',
      '/houses',
      '/street-food',
      '/restaurants',
      '/hotels',
      '/services',
      '/businesses',
      '/events',
      '/offers',
    ];
    const main = screen.getByRole('main');
    for (const to of seeAll) expect(main.querySelector(`section a[href="${to}"]`)).toBeInTheDocument();
  });

  it('labels its photographs and never uses one as the photo of a listed place', async () => {
    open('/', homeIs(sampleHome()));
    const place = (await screen.findByText('Srinivas Electricals')).closest('article');
    expect(within(place).queryByRole('img')).not.toBeInTheDocument();
    expect(screen.getByText(/Outside the Tenali Municipality building/)).toBeInTheDocument();
    expect(screen.getByText('Pictured: Garelu')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Photo credits' })).toHaveAttribute('href', '/photo-credits');
  });
});

describe('Locality', () => {
  it('asks the API for the chosen locality and remembers it', async () => {
    const { user, fetchMock } = open('/', homeIs(sampleHome()));
    await user.click(await screen.findByRole('button', { name: /Change locality/ }));
    await user.click(screen.getByRole('button', { name: 'Kothapet' }));
    await waitFor(() => expect(fetchMock.mock.lastCall[0]).toBe('/api/v1/home?locality=Kothapet'));
    expect(screen.getByRole('button', { name: /Kothapet.*Change locality/ })).toBeInTheDocument();
    expect(localStorage.getItem('mana.locality')).toBe('Kothapet');
  });
});

describe('Other pages', () => {
  it('searches from the hero', async () => {
    const { user, router } = open('/', homeIs(sampleHome()));
    await user.type(await screen.findByRole('searchbox'), 'bike rental in Tenali{Enter}');
    expect(router.state.location.pathname).toBe('/search');
    expect(router.state.location.search).toBe('?q=bike%20rental%20in%20Tenali');
  });

  it.each([
    ['/community', 'Community Around You'],
    ['/explore', 'Explore Tenali'],
    ['/activity', 'Activity'],
    ['/profile', 'Profile'],
    ['/photo-credits', 'Photo credits'],
    ['/search?q=zzzz', 'Results for "zzzz"'],
  ])('opens %s', async (path, title) => {
    open(path, homeIs(sampleHome()));
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it('shows a way back from an unknown address', async () => {
    open('/nope', homeIs({}));
    expect(await screen.findByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/');
  });
});
