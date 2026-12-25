import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { pressNext } from '../../test/walk.js';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const OFFER = {
  id: 'o1',
  placement: 'offer',
  title: '20% off lunch',
  subtitle: 'Weekdays',
  code: 'LUNCH20',
  sponsored: true,
  tag: 'Sponsored',
  module: 'restaurants',
  target: { type: 'place', id: 'f1' },
  targetName: 'Sai Spice',
  startsAt: '2020-01-01T00:00:00+05:30',
  endsAt: '2099-12-26T23:59:59+05:30',
  photos: [],
  isMine: false,
  review: null,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const offer = (extra) => ({ 'GET /promotions/o1': [200, { data: { ...OFFER, ...extra } }] });
const places = page([
  { id: 'f1', type: 'restaurant', name: 'Sai Spice', status: 'approved' },
  { id: 'f2', type: 'restaurant', name: 'Not checked yet', status: 'pending' },
]);

describe('offers', () => {
  it('lists offers with their label, each opening its page', async () => {
    openApp('/offers', { 'GET /promotions?page=1': page([OFFER]) });
    expect((await screen.findByText('20% off lunch')).closest('a')).toHaveAttribute('href', '/offers/o1');
    expect(screen.getByText('Sponsored')).toBeInTheDocument();
  });

  it('leads to the place it is for', async () => {
    openApp('/offers/o1', offer());
    expect(await screen.findByRole('link', { name: 'See Sai Spice' })).toHaveAttribute('href', '/places/f1');
    expect(screen.getByText('Sponsored')).toBeInTheDocument();
    expect(screen.getByText('26 Dec 2099')).toBeInTheDocument();
  });

  it('tells the owner when it is approved but not on show', async () => {
    const review = { status: 'approved', note: null, version: 'v' };
    openApp('/offers/o1', { ...signedIn, ...offer({ isMine: true, targetName: null, review }) });
    expect(await screen.findByText(/It is not shown now/)).toBeInTheDocument();
  });

  it('shows the price, the discount and who it is from', async () => {
    openApp(
      '/offers/o1',
      offer({
        target: null,
        targetName: null,
        businessName: 'Ravi Snacks',
        phone: '+919876543210',
        originalPrice: 400,
        offerPrice: 300,
        discountPercent: 25,
      }),
    );
    expect(await screen.findByText('₹300')).toBeInTheDocument();
    expect(screen.getByText('25% off')).toBeInTheDocument();
    expect(screen.getByText('Ravi Snacks')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+919876543210');
  });

  it('leads from an advertisement to its own page, with its own words', async () => {
    const ad = { placement: 'banner', link: 'https://example.com/silks', ctaText: 'Shop now' };
    openApp('/offers/o1', offer({ ...ad, target: null, targetName: null }));
    const link = await screen.findByRole('link', { name: 'Shop now' });
    expect(link).toHaveAttribute('href', 'https://example.com/silks');
    expect(screen.getByText('Opens example.com')).toBeInTheDocument();
  });

  const mine = (list) => ({
    ...signedIn,
    ...offer(),
    'GET /places/mine?page=1': list,
    'GET /street-food/mine?page=1': page([]),
    'GET /events/mine?page=1': page([]),
    'POST /promotions': [201, { data: OFFER }],
  });
  const days = () => {
    fireEvent.change(screen.getByLabelText(/^(First day|Valid from)/), { target: { value: '2099-12-01' } });
    fireEvent.change(screen.getByLabelText(/^Last day/), { target: { value: '2099-12-26' } });
  };

  it('sends an offer from someone without a business page', async () => {
    const { user, router, sent } = openApp('/offers/new', mine(page([])));
    await user.type(await screen.findByLabelText(/^Title/), 'Snack combo');
    await user.type(screen.getByLabelText(/^Short description/), 'Evenings only');
    await pressNext(user, 'Next: Price & Dates');
    await user.type(screen.getByLabelText(/^Original price \(₹\)/), '100');
    await user.type(screen.getByLabelText(/^Price now \(₹\)/), '80');
    days();
    await pressNext(user, 'Next: Business');
    await user.type(screen.getByLabelText(/^Business name/), 'Ravi Snacks');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await pressNext(user, 'Next: Poster');
    await user.type(screen.getByLabelText(/^Phone number/), '9876543210');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/offers/o1'));
    const [body] = sent('POST', '/promotions');
    expect(body).toMatchObject({
      placement: 'offer',
      title: 'Snack combo',
      businessName: 'Ravi Snacks',
      originalPrice: 100,
      offerPrice: 80,
      locality: 'Kothapet',
      phone: '9876543210',
    });
    for (const name of ['targetId', 'targetType', 'discountPercent']) expect(body).not.toHaveProperty(name);
  });

  it('sends an advertisement for one of your live places', async () => {
    const { user, router, sent } = openApp('/ads/new', mine(places));
    const target = await screen.findByLabelText(/Your business or event/);
    expect([...target.options].map((o) => o.text)).toEqual(['Nothing in particular', 'Sai Spice']);
    expect(screen.queryByLabelText(/^Code/)).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Card colour'), 'Blue');
    await user.type(screen.getByLabelText(/^Title/), 'Grand opening');
    await user.type(screen.getByLabelText(/^Short description/), 'Free sweets');
    await pressNext(user, 'Next: Dates');
    days();
    await pressNext(user, 'Next: Business');
    await user.selectOptions(target, 'Sai Spice');
    await user.type(screen.getByLabelText(/^Button text/), 'Visit us');
    await pressNext(user, 'Next: Poster');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/offers/o1'));
    expect(sent('POST', '/promotions')).toMatchObject([
      {
        placement: 'banner',
        targetType: 'place',
        targetId: 'f1',
        title: 'Grand opening',
        subtitle: 'Free sweets',
        ctaText: 'Visit us',
        tone: 'blue',
        startsAt: '2099-12-01',
        endsAt: '2099-12-26',
        photoIds: [],
      },
    ]);
  });
});
