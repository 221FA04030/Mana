import { act, cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createMemoryRouter, matchRoutes, RouterProvider } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { sampleHome } from '../test/homeFixture.js';
import { MODULES } from '../config/modules.js';
import { Providers } from './Providers.jsx';
import { routes } from './routes.jsx';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status });
const homeIs = (data) => vi.fn(async () => json({ data }));
const NONE = { data: [], meta: { page: 1, hasMore: false } };

const MEMBER = { id: '1', name: 'Ravi Teja', role: 'user', locality: null, avatarUrl: null };

/** `fetchMock` answers GET /home; everyone here is a signed-in member who has nothing to read. */
function open(path, fetchMock, options = null, hero = []) {
  vi.stubGlobal('fetch', async (url, init) => {
    if (url.startsWith('/api/v1/home')) return fetchMock(url, init);
    if (url.endsWith('/v1/hero')) return typeof hero === 'function' ? hero() : json({ data: hero });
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
  it('shows its sections in order, with real API data', async () => {
    open('/', homeIs(sampleHome()));
    await screen.findByText('Royal Enfield 350');
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Discover Tenali',
      'Featured in Tenali',
      'Community Around You',
      'Buy & Sell in Tenali',
      'Find Your Ride',
      'Find Your Next Home',
      'Explore Street Food & Dining',
      'Stay & Events in Tenali',
      'Local Pros & Businesses',
      'Local Offers & Deals',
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
    expect(await screen.findByText('Nothing for sale yet.')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Food' }));
    expect(router.state.location.pathname).toBe('/restaurants');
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
    expect(screen.getByRole('link', { name: 'Food' })).toBeInTheDocument();
    fetchMock.mockImplementation(homeIs(sampleHome()));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('Royal Enfield 350')).toBeInTheDocument();
  });

  it('links every post and listing, and each section with a page, to that page', async () => {
    open('/', homeIs(sampleHome()));
    const listing = (await screen.findByText('Royal Enfield 350')).closest('a');
    expect(listing).toHaveAttribute('href', '/listings/m1');
    expect(screen.getByText(/gongura stalls/).closest('a')).toHaveAttribute('href', '/posts/p1');
    const seeAll = [
      '/community',
      '/marketplace',
      '/rentals',
      '/houses',
      '/street-food',
      '/hotels',
      '/services',
      '/offers',
    ];
    const main = screen.getByRole('main');
    for (const to of seeAll) expect(main.querySelector(`section a[href="${to}"]`)).toBeInTheDocument();
  });

  it('features advertisements, businesses, rentals, events and offers in turn, and no empty section without them', async () => {
    open('/', homeIs(sampleHome()));
    const promos = await screen.findByRole('region', { name: 'Featured in Tenali' });
    const links = await within(promos).findAllByRole('link');
    expect(links.slice(0, 5).map((a) => a.getAttribute('href'))).toEqual([
      '/offers/b1',
      '/places/z1',
      '/listings/r1',
      '/events/e1',
      '/offers/o1',
    ]);
    expect(links).toHaveLength(10); // 4 advertisements, 1 business, 3 rentals, 1 event, 1 offer
    cleanup();
    open('/', homeIs({}));
    await screen.findByText('No posts yet.');
    expect(screen.queryByRole('region', { name: 'Featured in Tenali' })).not.toBeInTheDocument();
  });

  it('greets the person signed in by name', async () => {
    open('/', homeIs({}));
    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      /^Good (morning|afternoon|evening), Ravi Teja$/,
    );
  });

  it('has one Rentals shortcut instead of bikes and cars', async () => {
    open('/', homeIs({}));
    const shortcuts = await screen.findByRole('navigation', { name: 'Categories' });
    expect(within(shortcuts).getByRole('link', { name: 'Bike & Car Rentals' })).toHaveAttribute(
      'href',
      '/rentals',
    );
    expect(within(shortcuts).getAllByRole('link', { name: /bike|car/i })).toHaveLength(1);
  });

  it('has nine shortcuts with All chosen, and every category in the menu', async () => {
    const { user, router } = open('/', homeIs({}));
    const shortcuts = await screen.findByRole('navigation', { name: 'Categories' });
    const links = within(shortcuts).getAllByRole('link');
    expect(links.map((a) => [a.textContent, a.getAttribute('href')])).toEqual([
      ['All', '/'],
      ['Food', '/restaurants'],
      ['Bike & Car Rentals', '/rentals'],
      ['Buy & Sell', '/marketplace'],
      ['Events', '/events'],
      ['Offers', '/offers'],
      ['Services', '/services'],
      ['Community', '/community'],
      ['More', '/explore'],
    ]);
    expect(links.filter((a) => a.getAttribute('aria-current')).map((a) => a.textContent)).toEqual(['All']);
    await user.click(screen.getByRole('button', { name: 'Menu' }));
    const menu = screen.getByRole('dialog', { name: 'Menu' });
    for (const { label } of MODULES) expect(within(menu).getByRole('link', { name: label })).toBeVisible();
    await user.click(within(menu).getByRole('link', { name: 'Services' }));
    expect(router.state.location.pathname).toBe('/services');
    await waitFor(() => expect(menu).not.toHaveAttribute('open'));
  });

  it('has a photo card for each main part, and a way to all of them', async () => {
    open('/', homeIs({}));
    const cards = await screen.findByRole('navigation', { name: 'Explore by category' });
    expect(
      within(cards)
        .getAllByRole('link')
        .map((a) => a.getAttribute('href')),
    ).toEqual([
      '/restaurants',
      '/rentals',
      '/marketplace',
      '/houses',
      '/promotions',
      '/businesses',
      '/services',
      '/community',
    ]);
    const discover = screen.getByRole('region', { name: 'Discover Tenali' });
    expect(within(discover).getByRole('link', { name: 'Explore' })).toHaveAttribute('href', '/explore');
  });

  it('leaves out what an administrator switched off, and Food goes to the half still on', async () => {
    const switchedOff = ['restaurants', 'events', 'houses'];
    open('/', homeIs({}), { uploads: false, sample: false, switchedOff });
    const shortcuts = await screen.findByRole('navigation', { name: 'Categories' });
    await waitFor(() =>
      expect(within(shortcuts).queryByRole('link', { name: 'Events' })).not.toBeInTheDocument(),
    );
    expect(within(shortcuts).getByRole('link', { name: 'Food' })).toHaveAttribute('href', '/street-food');
    expect(screen.queryByRole('link', { name: /House Rentals/ })).not.toBeInTheDocument();
  });

  it('likes a post without leaving Home; an older API without likes still shows the number', async () => {
    const home = sampleHome();
    home.community[0].likedByMe = false;
    const { user, router } = open('/', homeIs(home));
    const region = await screen.findByRole('region', { name: 'Community Around You' });
    await user.click(await within(region).findByRole('button', { name: 'Like, 34 so far' }));
    expect(router.state.location.pathname).toBe('/');
    expect(within(region).getAllByRole('button')).toHaveLength(1);
    expect(within(region).getByText('28')).toBeInTheDocument();
  });
});

const SLIDES = [
  {
    id: 'e1',
    type: 'event',
    title: 'Sankranti Sambaralu',
    text: 'Kaviraja Park',
    startsAt: '2099-01-14T12:30:00.000Z',
    cta: 'See event',
    imageUrl: 'https://res.cloudinary.com/demo/e1',
  },
  {
    id: 'o1',
    type: 'offer',
    title: 'Biryani for two',
    text: 'Weekday lunch',
    cta: 'View offer',
    imageUrl: 'https://res.cloudinary.com/demo/o1',
  },
  {
    id: 'a1',
    type: 'ad',
    title: 'New silks',
    text: 'On Main Road',
    cta: 'Shop now',
    imageUrl: 'https://res.cloudinary.com/demo/a1',
  },
];

describe('Home hero', () => {
  afterEach(() => vi.useRealTimers());

  it('shows each promotion with its kind, words and button, in the order the API gives', async () => {
    open('/', homeIs({}), null, SLIDES);
    const hero = await screen.findByRole('region', { name: 'Events and promotions' });
    const slides = within(hero).getAllByRole('group', { name: /of 3/ });
    expect(slides.map((slide) => within(slide).getByRole('link').getAttribute('href'))).toEqual([
      '/events/e1',
      '/offers/o1',
      '/offers/a1',
    ]);
    expect(slides[0]).toHaveTextContent('EventSankranti SambaraluJan 14 · 6:00 PM · Kaviraja ParkSee event');
    expect(slides[1]).toHaveTextContent('OfferBiryani for twoWeekday lunchView offer');
    expect(slides[2]).toHaveTextContent('AdNew silksOn Main RoadShop now');
    expect(hero.querySelectorAll('[data-current]')).toHaveLength(3);
    expect(screen.queryByRole('region', { name: 'Around Tenali' })).not.toBeInTheDocument();
  });

  it('shows Gandhi Chowk only when there is nothing to promote, or it cannot be loaded', async () => {
    open('/', homeIs({}));
    expect(await screen.findByRole('region', { name: 'Around Tenali' })).toHaveTextContent('Gandhi Chowk');
    expect(screen.queryByRole('button', { name: /slides/ })).not.toBeInTheDocument();
    cleanup();
    open('/', homeIs({}), null, () => json({ error: { message: 'Not found' } }, 404));
    expect(await screen.findByRole('region', { name: 'Around Tenali' })).toHaveTextContent('Gandhi Chowk');
  });

  it('has nothing to move or pause with one slide', async () => {
    open('/', homeIs({}), null, SLIDES.slice(0, 1));
    expect(await screen.findByText('Sankranti Sambaralu')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /slides/ })).not.toBeInTheDocument();
  });

  it('does not show an advertisement a second time below', async () => {
    const [banner] = sampleHome().banners;
    open('/', homeIs(sampleHome()), null, [{ ...SLIDES[2], id: banner.id }]);
    const below = await screen.findByRole('region', { name: 'Featured in Tenali' });
    expect(await within(below).findAllByRole('link')).toHaveLength(9);
    expect(within(below).queryByText(banner.title)).not.toBeInTheDocument();
  });

  it('moves on by itself until paused', async () => {
    open('/', homeIs({}), null, SLIDES);
    const pause = await screen.findByRole('button', { name: 'Pause slides' });
    const strip = screen.getByRole('group', { name: 'Slides' });
    Object.defineProperty(strip, 'clientWidth', { value: 300 });
    strip.getBoundingClientRect = () => ({ bottom: 200 });
    strip.scrollTo = vi.fn();
    // The clock starts with the timers: pausing and playing again makes a new one on the pretend clock.
    vi.useFakeTimers();
    fireEvent.click(pause);
    vi.advanceTimersByTime(20_000);
    expect(strip.scrollTo).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Play slides' }));
    vi.advanceTimersByTime(5_100);
    expect(strip.scrollTo).toHaveBeenCalledWith({ left: 300, behavior: 'smooth' });
  });

  it('starts paused for people who ask for less motion', async () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    open('/', homeIs({}), null, SLIDES);
    expect(await screen.findByRole('button', { name: 'Play slides' })).toBeInTheDocument();
  });
});

describe('The floating navigation', () => {
  it('has five places, with Create in the middle', async () => {
    const { user, router } = open('/', homeIs({}));
    await screen.findByText('No posts yet.');
    const bar = screen.getAllByRole('navigation', { name: 'Main' }).at(-1);
    const names = within(bar)
      .getAllByRole('link')
      .map((a) => a.getAttribute('aria-label') ?? a.textContent);
    expect(names).toEqual(['Home', 'Discover', 'Create post', 'Community', 'Profile']);
    expect(within(bar).getByRole('link', { name: 'Home' })).toHaveAttribute('aria-current', 'page');
    await user.click(within(bar).getByRole('link', { name: 'Create post' }));
    expect(router.state.location.pathname).toBe('/community/new');
  });
});

describe('Locality', () => {
  it('asks the API for the chosen locality and remembers it', async () => {
    const { user, fetchMock } = open('/', homeIs(sampleHome()));
    await user.click(await screen.findByRole('button', { name: /Change locality/ }));
    await user.click(screen.getByRole('button', { name: 'Kothapet' }));
    await waitFor(() => expect(fetchMock.mock.lastCall[0]).toBe('/api/v1/home?locality=Kothapet'));
    expect(screen.getByText('Kothapet · Tenali, AP')).toBeInTheDocument();
    expect(localStorage.getItem('mana.locality')).toBe('Kothapet');
  });
});

describe('Voice search', () => {
  let heard;
  class Recognition {
    constructor() {
      heard = this;
    }
    start() {}
    stop() {
      this.onend();
    }
    abort() {}
  }

  it('searches for what was said', async () => {
    vi.stubGlobal('webkitSpeechRecognition', Recognition);
    const { user, router } = open('/', homeIs({}));
    const mic = await screen.findByRole('button', { name: 'Search by voice' });
    await user.click(mic);
    expect(mic).toHaveAttribute('aria-pressed', 'true');
    act(() => {
      heard.onresult({ results: [[{ transcript: 'Biryani near me.' }]] });
      heard.onend();
    });
    await waitFor(() => expect(router.state.location.search).toBe('?q=Biryani%20near%20me'));
    expect(screen.getByRole('searchbox')).toHaveValue('Biryani near me');
  });

  it('says what to do when the microphone is not allowed', async () => {
    vi.stubGlobal('webkitSpeechRecognition', Recognition);
    const { user } = open('/', homeIs({}));
    await user.click(await screen.findByRole('button', { name: 'Search by voice' }));
    act(() => {
      heard.onerror({ error: 'not-allowed' });
      heard.onend();
    });
    expect(screen.getByText(/Allow the microphone/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Search by voice' })).toHaveAttribute('aria-pressed', 'false');
  });

  it('is left out where the browser cannot listen', async () => {
    open('/', homeIs({}));
    await screen.findByRole('searchbox');
    expect(screen.queryByRole('button', { name: 'Search by voice' })).not.toBeInTheDocument();
  });
});

describe('Other pages', () => {
  it('searches from the header', async () => {
    const { user, router } = open('/', homeIs(sampleHome()));
    await user.type(await screen.findByRole('searchbox'), 'bike rental in Tenali{Enter}');
    expect(router.state.location.pathname).toBe('/search');
    expect(router.state.location.search).toBe('?q=bike%20rental%20in%20Tenali');
  });

  it.each([
    ['/community', 'Community Around You'],
    ['/explore', 'Discover Tenali'],
    ['/photo-credits', 'Photo credits'],
    ['/activity', 'Activity'],
    ['/profile', 'Profile'],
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
