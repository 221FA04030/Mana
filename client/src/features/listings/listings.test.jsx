import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const TABLE = {
  id: 'm1',
  type: 'product',
  title: 'Teak table',
  price: 3500,
  condition: 'good',
  status: 'active',
};
const DETAIL = {
  ...TABLE,
  description: 'Hardly used',
  locality: 'Nazirpet',
  address: '',
  createdAt: new Date().toISOString(),
  photos: [],
  details: { condition: 'good' },
  owner: { id: 'u2', name: 'Lakshmi', avatarUrl: null, locality: null },
  isMine: false,
  isSaved: false,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const detail = (extra) => ({ ...signedIn, 'GET /listings/m1': [200, { data: { ...DETAIL, ...extra } }] });

describe('browsing', () => {
  it('filters through the address, so results can be shared', async () => {
    const { user, router } = openApp('/marketplace', {
      'GET /listings?type=product&page=1': page([TABLE]),
      'GET /listings?type=product&q=lamp&page=1': page([TABLE]),
      'GET /listings?type=product&q=lamp&maxPrice=500&page=1': page([]),
    });
    expect((await screen.findByText('Teak table')).closest('a')).toHaveAttribute('href', '/listings/m1');
    await user.type(screen.getByRole('searchbox', { name: 'Search products' }), 'lamp{Enter}');
    expect(router.state.location.search).toBe('?q=lamp');
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.type(screen.getByLabelText('Up to ₹'), '500');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?q=lamp&maxPrice=500');
    await user.click(screen.getByRole('button', { name: /Remove.*Up to ₹500/ }));
    expect(router.state.location.search).toBe('?q=lamp');
    await user.click(screen.getByRole('button', { name: /Remove.*lamp/ }));
    expect(await screen.findByText('Teak table')).toBeInTheDocument();
  });
});

describe('homes', () => {
  const FLAT = { id: 'h1', type: 'house', title: 'Bright flat', kind: 'flat', rentPerMonth: 9000 };

  it('narrows to who a home suits, and lets that go again', async () => {
    const { user, router } = openApp('/houses', {
      'GET /listings?type=house&page=1': page([FLAT]),
      'GET /listings?type=house&suits=bachelors&page=1': page([]),
    });
    await screen.findByText('Bright flat');
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.selectOptions(screen.getByLabelText('Suits'), 'Bachelors');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
    expect(router.state.location.search).toBe('?suits=bachelors');
    await user.click(screen.getByRole('button', { name: /Remove.*Bachelors/ }));
    expect(await screen.findByText('Bright flat')).toBeInTheDocument();
  });

  it('counts the photos on a card only when there are more than the one shown', async () => {
    const photo = { imageUrl: 'https://res.cloudinary.com/mana/one.jpg' };
    openApp('/houses', {
      'GET /listings?type=house&page=1': page([
        { ...FLAT, ...photo, photoCount: 4 },
        { ...FLAT, ...photo, id: 'h2', title: 'Small flat', photoCount: 1 },
      ]),
    });
    await screen.findByText('Small flat');
    expect(screen.getAllByText('photos').map((label) => label.parentElement.textContent)).toEqual([
      expect.stringMatching(/4 photos$/),
    ]);
  });
});

describe('choosing at a glance', () => {
  it('narrows to a category and puts the cheapest first', async () => {
    const { user, router } = openApp('/marketplace', {
      'GET /listings?type=product&page=1': page([TABLE]),
      'GET /listings?type=product&category=furniture&page=1': page([TABLE]),
      'GET /listings?type=product&category=furniture&sort=price_low&page=1': page([TABLE]),
      'GET /listings?type=product&sort=price_low&page=1': page([TABLE]),
    });
    const furniture = await screen.findByRole('button', { name: 'Furniture' });
    await user.click(furniture);
    expect(router.state.location.search).toBe('?category=furniture');
    expect(await screen.findByRole('heading', { level: 2, name: 'Furniture' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Order'), 'Price: low to high');
    expect(router.state.location.search).toBe('?category=furniture&sort=price_low');
    await user.click(screen.getByRole('button', { name: 'All' }));
    expect(router.state.location.search).toBe('?sort=price_low');
  });
});

describe('a listing', () => {
  it('goes back to Home when it was opened from a link', async () => {
    const { user, router } = openApp('/listings/m1', {
      ...detail(),
      'GET /home': [200, { data: {} }],
    });
    await screen.findByText('₹3,500');
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(router.state.location.pathname).toBe('/');
  });

  it('shows the phone number only after asking', async () => {
    const { user } = openApp('/listings/m1', {
      ...detail(),
      'POST /listings/m1/contact': [200, { data: { phone: '+919876543210' } }],
    });
    expect(await screen.findByText('₹3,500')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Show phone number' }));
    expect(await screen.findByRole('link', { name: 'Call +919876543210' })).toHaveAttribute(
      'href',
      'tel:+919876543210',
    );
    expect(screen.getByRole('link', { name: 'WhatsApp' }).href).toContain('https://wa.me/919876543210?text=');
    expect(screen.queryByRole('link', { name: 'Edit' })).not.toBeInTheDocument();
  });

  it.each(['bike', 'car'])('offers a call and WhatsApp straight away on a %s', async (type) => {
    const { user, sent } = openApp('/listings/m1', {
      ...detail({ type, details: {} }),
      'POST /listings/m1/contact': [200, { data: { phone: '+919876543210' } }],
    });
    const open = vi.spyOn(window, 'open').mockReturnValue(null);
    expect(await screen.findByRole('button', { name: 'Call Owner' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Chat on WhatsApp' }));
    await waitFor(() => expect(open.mock.calls[0]?.[0]).toContain('https://wa.me/919876543210?text='));
    expect(sent('POST', '/listings/m1/contact')).toHaveLength(1);
    expect(screen.getByRole('link', { name: 'Call Owner' })).toHaveAttribute('href', 'tel:+919876543210');
    open.mockRestore();
  });

  it('gives its owner edit, sold and delete instead', async () => {
    const { user, sent } = openApp('/listings/m1', {
      ...detail({ isMine: true, phone: '+919876543210' }),
      'PATCH /listings/m1/status': [200, { data: DETAIL }],
    });
    expect(await screen.findByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/listings/m1/edit');
    expect(screen.queryByRole('button', { name: 'Show phone number' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Mark as sold' }));
    await waitFor(() => expect(sent('PATCH', '/listings/m1/status')).toEqual([{ status: 'closed' }]));
  });
});

describe('the listing form', () => {
  it('asks for a car in four steps, then sends numbers and yes/no answers in the right form', async () => {
    const { user, router, sent } = openApp('/listings/new?type=car', {
      ...detail(),
      'POST /listings': [201, { data: DETAIL }],
    });
    const next = async (name) => {
      await waitFor(async () => {
        await user.click(screen.getByRole('button', { name }));
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
      });
    };
    await user.click(await screen.findByRole('button', { name: 'Next: Vehicle Info' }));
    expect(screen.getByLabelText(/^Listing Title/)).toBeInvalid();
    await user.type(screen.getByLabelText(/^Listing Title/), 'Swift');
    await user.type(screen.getByLabelText(/^Rent per day/), '1400');
    await next('Next: Vehicle Info');
    await user.selectOptions(screen.getByLabelText(/^Brand/), 'Maruti Suzuki');
    await user.selectOptions(screen.getByLabelText(/^Type/), 'Hatchback');
    await user.selectOptions(screen.getByLabelText(/^Fuel Type/), 'Petrol');
    await user.click(screen.getByLabelText('Manual'));
    await user.type(screen.getByLabelText('Per Week (₹)'), '9000');
    await user.click(screen.getByLabelText('No'));
    await next('Next: Location');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await next('Next: Photos');
    await user.type(screen.getByLabelText(/^Your phone number/), '9876543210');
    // The last button waits a moment, so a second tap on Next cannot send the form.
    await waitFor(async () => {
      const submit = screen.queryByRole('button', { name: 'Submit car for approval' });
      if (submit) await user.click(submit);
      expect(router.state.location.pathname).toBe('/listings/m1');
    });
    expect(sent('POST', '/listings')).toEqual([
      {
        type: 'car',
        title: 'Swift',
        price: 1400,
        brand: 'Maruti Suzuki',
        kind: 'hatchback',
        fuel: 'petrol',
        gearbox: 'manual',
        pricePerWeek: 9000,
        available: true,
        seats: 5,
        ac: false,
        driver: 'self',
        locality: 'Kothapet',
        address: '',
        description: '',
        phone: '9876543210',
        photoIds: [],
      },
    ]);
  });

  it.each(['active', 'pending'])('posts an item without promising a review (%s)', async (status) => {
    const { user, sent } = openApp('/listings/new?type=product', {
      ...detail({ status, isMine: true }),
      'POST /listings': [201, { data: { ...DETAIL, status, isMine: true } }],
    });
    const next = async (name) => {
      await waitFor(async () => {
        await user.click(screen.getByRole('button', { name }));
        expect(screen.queryByRole('button', { name })).not.toBeInTheDocument();
      });
    };
    await user.type(await screen.findByLabelText(/^Listing Title/), 'Teak table');
    await user.type(screen.getByLabelText(/^Price/), '3500');
    await user.selectOptions(screen.getByLabelText(/^Category/), 'Furniture');
    await next('Next: Item Details');
    await user.click(await screen.findByLabelText('Good'));
    await next('Next: Location');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await next('Next: Photos');
    await user.type(screen.getByLabelText(/^Your phone number/), '9876543210');
    const submit = await screen.findByRole('button', { name: 'Post item' });
    expect(screen.queryByRole('button', { name: /review|approval/i })).not.toBeInTheDocument();
    await waitFor(async () => {
      if (submit.isConnected) await user.click(submit);
      expect(sent('POST', '/listings')).toHaveLength(1);
    });
  });

  it('shows each problem next to its field', async () => {
    const { user } = openApp('/listings/new?type=house', {
      ...signedIn,
    });
    await user.click(await screen.findByRole('button', { name: 'Next: Home Details' }));
    expect(await screen.findByText('Enter a price in whole rupees')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Rent per month \(₹\)/)).toBeInvalid();
  });

  it('fills in the current values when editing', async () => {
    openApp('/listings/m1/edit', detail({ isMine: true, phone: '+919876543210' }));
    expect(await screen.findByLabelText(/^Listing Title/)).toHaveValue('Teak table');
    expect(screen.getByLabelText('Good')).toBeChecked();
    expect(screen.getByLabelText(/^Your phone number/)).toHaveValue('+919876543210');
  });

  it('does not open for someone else', async () => {
    openApp('/listings/m1/edit', detail());
    expect(await screen.findByText('Only its owner can edit this listing')).toBeInTheDocument();
  });
});
