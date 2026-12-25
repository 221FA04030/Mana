import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { textToMenu } from '../../config/streetFood.js';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { pressNext } from '../../test/walk.js';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const STALL = {
  id: 's1',
  type: 'street-food',
  name: 'Babai Tiffins',
  category: 'tiffins',
  dishes: ['Punugulu'],
  locality: 'Kothapet',
  address: 'Guntur Road',
  hours: '6 AM to 11 AM',
  priceFrom: 30,
  priceTo: 60,
  rating: null,
  status: 'approved',
  imageUrl: null,
  vendorName: 'Venkat',
  description: null,
  items: [
    { name: 'Punugulu', price: 30 },
    { name: 'Upma', price: null },
  ],
  phone: '+919876543210',
  ratingCount: null,
  photos: [],
  isMine: false,
  isSaved: false,
  review: null,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const stall = (extra) => ({ 'GET /street-food/s1': [200, { data: { ...STALL, ...extra } }] });

describe('street food', () => {
  it('filters by category', async () => {
    const { user } = openApp('/street-food', {
      'GET /street-food?page=1': page([STALL]),
      'GET /street-food/popular?page=1': page([]),
      'GET /street-food?category=momos&page=1': page([]),
    });
    expect((await screen.findByText('Babai Tiffins')).closest('a')).toHaveAttribute(
      'href',
      '/street-food/s1',
    );
    expect(screen.queryByText('Popular street food')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Momos' }));
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
  });

  it('shows the menu, and how to call and get there', async () => {
    openApp('/street-food/s1', stall());
    expect(await screen.findByRole('link', { name: 'Call Vendor' })).toHaveAttribute(
      'href',
      'tel:+919876543210',
    );
    expect(screen.getByRole('link', { name: 'Get Directions' })).toBeInTheDocument();
    expect(screen.getByText('₹30')).toBeInTheDocument();
    expect(screen.getByText('Upma')).toBeInTheDocument();
  });

  it('adds a stall with its menu, leaving out empty rows', async () => {
    const mine = { isMine: true, review: { status: 'pending', note: null, version: 'v' } };
    const { user, router, sent } = openApp('/street-food/new', {
      ...signedIn,
      ...stall(mine),
      'POST /street-food': [201, { data: { ...STALL, ...mine } }],
    });
    await user.type(await screen.findByLabelText(/^Stall name/), 'Babai Tiffins');
    await user.selectOptions(screen.getByLabelText(/^Category/), 'Tiffins');
    await pressNext(user, 'Next: Menu');
    await user.type(screen.getByLabelText('Food item 1'), 'Punugulu');
    await user.type(screen.getAllByLabelText('Price (₹)')[0], '30');
    await user.click(screen.getByRole('button', { name: 'Add food item' }));
    await user.click(screen.getByRole('button', { name: 'Add food item' }));
    await user.type(screen.getByLabelText('Food item 3'), 'Upma');
    await pressNext(user, 'Next: Location');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await user.type(screen.getByLabelText(/^Address/), 'Guntur Road');
    await pressNext(user, 'Next: Photos');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/submissions/stall/s1'));
    const [body] = sent('POST', '/street-food');
    expect(body.items).toEqual([{ name: 'Punugulu', price: 30 }, { name: 'Upma' }]);
    expect(body).not.toHaveProperty('itemName');
  });

  it('reads the menu an administrator writes as text', () => {
    expect(textToMenu('Idli, 3 pieces ₹30\n\nUpma')).toEqual([
      { name: 'Idli, 3 pieces', price: 30 },
      { name: 'Upma' },
    ]);
  });
});
