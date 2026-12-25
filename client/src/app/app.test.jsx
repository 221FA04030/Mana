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
  const inDays = (days) => new Date(Date.now() + days * 86_400_000).toISOString();
  const services = async () =>
    within(await screen.findByRole('region', { name: 'Quick Services' })).getAllByRole('link');
  const cards = async () => {
    const region = await screen.findByRole('region', { name: "What's Happening in Tenali" });
    await within(region).findByText('Event');
    return within(region).getAllByRole('listitem');
  };

  it('has the parts of the reference, in its order', async () => {
    open('/', homeIs(sampleHome()));
    await cards();
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Quick Services',
      'Community',
      'Street Food Near You',
      'Buy & Sell',
      'Bike & Car Rentals',
      'House Rentals',
      'Food & Restaurants',
      'Events',
      "What's Happening in Tenali",
      'Local Businesses',
      'Explore Local Businesses',
    ]);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('ManaTenali home');
    expect(screen.queryByRole('note')).not.toBeInTheDocument();
  });

  it('has ten services, each opening a page of its own', async () => {
    const { user, router } = open('/', homeIs({}));
    const links = (await services()).filter((link) => link.closest('li'));
    expect(links.map((link) => [link.textContent.trim(), link.getAttribute('href')])).toEqual([
      ['Community', '/community'],
      ['Buy & Sell', '/marketplace'],
      ['Rentals', '/rentals'],
      ['House Rentals', '/houses'],
      ['Food & Restaurants', '/restaurants'],
      ['Street Food', '/street-food'],
      ['Events', '/events'],
      ['Services', '/services'],
      ['Jobs', '/jobs'],
      ['More', '/explore'],
    ]);
    for (const link of links) {
      const [path] = link.getAttribute('href').split('?');
      expect(matchRoutes(routes, path).at(-1).route.path, path).toBe(path.slice(1));
    }
    await user.click(links[4]);
    expect(router.state.location.pathname).toBe('/restaurants');
  });

  it('leaves out what an administrator has switched off', async () => {
    open('/', homeIs({}), { switchedOff: ['bikes', 'cars', 'offers', 'businesses'] });
    await waitFor(async () => expect(await services()).toHaveLength(10)); // nine and View All
    expect(screen.queryByRole('link', { name: 'Rentals' })).not.toBeInTheDocument();
    expect((await cards()).map((card) => card.querySelector('h3').textContent)).toEqual([
      'Events in Tenali',
      'Updates from your town',
    ]);
    expect(screen.queryByText('Explore Local Businesses')).not.toBeInTheDocument();
  });

  it('shows a real event, offer and post, and never calls a post news', async () => {
    const home = {
      events: [
        { id: 'e1', name: 'College fest', startsAt: inDays(2), endsAt: inDays(2) },
        {
          id: 'e2',
          name: 'Sankranti Jathara',
          startsAt: '2099-01-10T06:00:00Z',
          endsAt: '2099-01-14T06:00:00Z',
          imageUrl: 'https://res.cloudinary.com/demo/e2',
        },
      ],
      offers: [{ id: 'o1', title: 'Biryani Fest', discountPercent: 40, endsAt: inDays(5) }],
      community: [
        {
          id: 'p1',
          text: 'Road work near the bus stand',
          locality: 'Kothapet',
          author: { id: 'u1', name: 'Ravi' },
          createdAt: inDays(-1),
          likeCount: 0,
          commentCount: 0,
        },
      ],
    };
    open('/', homeIs(home));
    const shown = await cards();
    expect(shown.map((card) => card.textContent)).toEqual([
      'EventSankranti JatharaJan 10 – Jan 14',
      'OfferBiryani Fest40% off',
      'UpdateRoad work near the bus standKothapet',
    ]);
    expect(shown.map((card) => card.querySelector('a').getAttribute('href'))).toEqual([
      '/events/e2',
      '/offers/o1',
      '/posts/p1',
    ]);
    const pictures = shown.map((card) => card.querySelector('img')?.getAttribute('src'));
    expect(pictures).toEqual([
      'https://res.cloudinary.com/demo/e2',
      '/images/home/biryani-offer.jpg',
      undefined,
    ]);
  });

  it('says so when there is nothing yet, and invents nothing', async () => {
    open('/', homeIs({}));
    const shown = await cards();
    expect(shown.map((card) => [card.textContent, card.querySelector('a').getAttribute('href')])).toEqual([
      ['EventEvents in TenaliNone yet', '/events'],
      ['OfferOffers from local shopsNone yet', '/offers'],
      ['UpdateUpdates from your townNone yet', '/community'],
    ]);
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
    expect(await screen.findByRole('alert')).toHaveTextContent("Local updates didn't load");
    expect(await services()).toHaveLength(11);
    fetchMock.mockImplementation(homeIs(sampleHome()));
    await user.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await cards()).toHaveLength(3);
  });

  it('leads to every local business', async () => {
    open('/', homeIs({}));
    const banner = await screen.findByRole('region', { name: 'Explore Local Businesses' });
    expect(within(banner).getByRole('link')).toHaveAttribute('href', '/businesses');
  });

  it('has every category in the menu', async () => {
    const { user, router } = open('/', homeIs({}));
    await user.click(await screen.findByRole('button', { name: 'Menu' }));
    const menu = screen.getByRole('dialog', { name: 'Menu' });
    for (const { label } of MODULES)
      expect(within(menu).getByRole('link', { name: new RegExp(`^(Local )?${label}$`) })).toBeVisible();
    await user.click(within(menu).getByRole('link', { name: 'Services' }));
    expect(router.state.location.pathname).toBe('/services');
    // That page has a heading of its own, so the menu goes with the header.
    await waitFor(() => expect(menu).not.toBeInTheDocument());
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

  const hrefs = (hero) =>
    within(hero)
      .getAllByRole('group', { name: / of / })
      .map((slide) => within(slide).getByRole('link').getAttribute('href'));

  it('shows each promotion with its kind, words and button, in the order given, and nothing else', async () => {
    open('/', homeIs({}), null, SLIDES);
    await screen.findAllByText('Sankranti Sambaralu');
    const hero = screen.getByRole('region', { name: 'Events and promotions' });
    expect(hrefs(hero)).toEqual(['/events/e1', '/offers/o1', '/offers/a1']);
    const slides = within(hero).getAllByRole('group', { name: / of 3/ });
    expect(slides[0]).toHaveTextContent('EventSankranti SambaraluJan 14 · 6:00 PM · Kaviraja ParkSee event');
    expect(slides[1]).toHaveTextContent('OfferBiryani for twoWeekday lunchView offer');
    expect(slides[2]).toHaveTextContent('AdNew silksOn Main RoadShop now');
    expect(hero.querySelectorAll('[data-current]')).toHaveLength(3);
    expect(screen.queryByText('Beautiful Places in Tenali')).not.toBeInTheDocument();
  });

  const PLACES = [
    { id: 's1', type: 'sight', title: 'Tenali Town Church', imageUrl: 'https://res.cloudinary.com/demo/s1' },
    { id: 's2', type: 'sight', title: 'Statue Junction', imageUrl: 'https://res.cloudinary.com/demo/s2' },
  ];

  it('shows photographs of Tenali with only a name and the town on them', async () => {
    open('/', homeIs({}), null, PLACES);
    expect(await screen.findByRole('heading', { name: 'Beautiful Places in Tenali' })).toBeInTheDocument();
    const section = screen.getByRole('region', { name: 'Beautiful Places in Tenali' });
    const slides = within(section).getAllByRole('group', { name: / of 2/ });
    expect(slides.map((slide) => slide.textContent)).toEqual([
      'Tenali Town ChurchTenali, Andhra Pradesh',
      'Statue JunctionTenali, Andhra Pradesh',
    ]);
    expect(within(section).queryByRole('link')).not.toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Events and promotions' })).not.toBeInTheDocument();
  });

  it('has no dots, copy or pause button for a single slide', async () => {
    open('/', homeIs({}), null, PLACES.slice(0, 1));
    expect(await screen.findAllByText('Tenali Town Church')).toHaveLength(1);
    expect(document.querySelector('[data-current]')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Pause slides' })).not.toBeInTheDocument();
  });

  it('leaves nothing behind when there is nothing to show, or it cannot be loaded', async () => {
    const isGone = async () => {
      await screen.findByText('Events in Tenali');
      await waitFor(() => expect(document.querySelector('main .aspect-hero')).toBeNull());
      expect(document.querySelector('[aria-roledescription="carousel"]')).toBeNull();
      expect(screen.queryByText('Beautiful Places in Tenali')).not.toBeInTheDocument();
    };
    open('/', homeIs({}));
    await isGone();
    cleanup();
    open('/', homeIs({}), null, () => json({ error: { message: 'Not found' } }, 404));
    await isGone();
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
    await screen.findByText('Events in Tenali');
    const bar = screen.getAllByRole('navigation', { name: 'Main' }).at(-1);
    const names = within(bar)
      .getAllByRole('link')
      .map((a) => a.getAttribute('aria-label') ?? a.textContent);
    expect(names).toEqual(['Home', 'My Activity', 'Create post', 'Community', 'Profile']);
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
    expect(screen.getByText('Kothapet, Tenali')).toBeInTheDocument();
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
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue('Biryani near me'));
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

  it('is left out in the Android app, which does not ask for the microphone', async () => {
    vi.stubGlobal('webkitSpeechRecognition', Recognition);
    vi.stubGlobal('Capacitor', { isNativePlatform: () => true });
    open('/', homeIs({}));
    await screen.findByRole('searchbox');
    expect(screen.queryByRole('button', { name: 'Search by voice' })).not.toBeInTheDocument();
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
    ['/community', 'Community'],
    ['/explore', 'Discover Tenali'],
    ['/photo-credits', 'Photo credits'],
    ['/activity', 'My Activity'],
    ['/profile', 'My Profile'],
    ['/profile/edit', 'Personal Information'],
    ['/profile/security', 'Account & Security'],
    ['/profile/permissions', 'Notifications & Permissions'],
    ['/search?q=zzzz', 'Results for "zzzz"'],
  ])('opens %s', async (path, title) => {
    open(path, homeIs(sampleHome()));
    expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
  });

  it.each([
    ['/', true],
    ['/search?q=zzzz', true],
    ['/marketplace', false],
    ['/listings/new?type=product', false],
    ['/rentals', false],
    ['/community/new', false],
  ])('%s has the shared header: %s', async (path, hasHeader) => {
    open(path, homeIs(sampleHome()));
    await screen.findByRole('main');
    expect(screen.queryAllByRole('searchbox', { name: 'Search Tenali' })).toHaveLength(hasHeader ? 1 : 0);
  });

  it('shows a way back from an unknown address', async () => {
    open('/nope', homeIs({}));
    expect(await screen.findByRole('link', { name: 'Go to Home' })).toHaveAttribute('href', '/');
  });
});
