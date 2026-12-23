import { screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { pressNext } from '../../test/walk.js';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const VERSION = '2026-12-01T10:00:00.000Z';
const PLACE = {
  id: 'f1',
  type: 'restaurant',
  name: 'Sai Spice',
  category: 'Andhra Dining',
  knownFor: 'Biryani',
  description: null,
  locality: 'Bose Road',
  address: 'Bose Rd',
  hours: null,
  phone: '+918644223344',
  priceFrom: null,
  priceTo: null,
  rating: null,
  ratingCount: 0,
  photos: [],
  isMine: false,
  review: null,
};
const as = (role) => ({ 'GET /auth/me': [200, { data: { ...RAVI, role } }] });
const place = (extra) => ({ 'GET /places/f1': [200, { data: { ...PLACE, ...extra } }] });
const pending = { review: { status: 'pending', note: null, version: VERSION } };

describe('a place', () => {
  it('shows only what is known, with call and directions', async () => {
    openApp('/places/f1', place());
    expect(await screen.findByRole('heading', { level: 1, name: 'Sai Spice' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Call' })).toHaveAttribute('href', 'tel:+918644223344');
    expect(decodeURIComponent(screen.getByRole('link', { name: 'Directions' }).href)).toContain(
      'destination=Sai Spice, Bose Rd, Bose Road, Tenali',
    );
    for (const label of ['Open', 'Rooms per night'])
      expect(screen.queryByText(label)).not.toBeInTheDocument();
    expect(screen.queryByText(/ratings/)).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('tells the owner why it was sent back', async () => {
    const review = { status: 'rejected', note: 'Add the full address', version: VERSION };
    openApp('/places/f1', { ...as('user'), ...place({ isMine: true, review }) });
    expect(await screen.findByText('Reason: Add the full address')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/places/f1/edit');
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });

  it('lets an admin approve exactly what they saw', async () => {
    const { user, sent } = openApp('/places/f1', {
      ...as('admin'),
      ...place({ review: { ...pending.review, canReview: true } }),
      'PATCH /places/f1/review': [200, { data: PLACE }],
    });
    await user.click(await screen.findByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(sent('PATCH', '/places/f1/review')).toEqual([{ decision: 'approved', version: VERSION }]),
    );
  });

  it('asks an admin for a reason when sending back', async () => {
    const { user, sent } = openApp('/places/f1', {
      ...as('admin'),
      ...place({ review: { ...pending.review, canReview: true } }),
      'PATCH /places/f1/review': [200, { data: PLACE }],
    });
    await user.click(await screen.findByRole('button', { name: 'Send back' }));
    await user.type(screen.getByLabelText('Reason for the owner'), 'No address');
    await user.click(screen.getByRole('button', { name: 'Send back' }));
    await waitFor(() =>
      expect(sent('PATCH', '/places/f1/review')).toEqual([
        { decision: 'rejected', note: 'No address', version: VERSION },
      ]),
    );
  });
});

describe('finding and adding places', () => {
  it('lists services with a page link and a separate call link', async () => {
    const item = {
      id: 's1',
      type: 'service',
      name: 'Srinivas',
      trade: 'Electrician',
      phone: '+919876543210',
    };
    openApp('/services', { 'GET /places?type=service&page=1': page([item]) });
    expect(await screen.findByRole('link', { name: 'Srinivas' })).toHaveAttribute('href', '/places/s1');
    expect(screen.getByRole('link', { name: 'Call Srinivas' })).toHaveAttribute('href', 'tel:+919876543210');
    expect(screen.getByRole('link', { name: 'Message Srinivas on WhatsApp' }).href).toContain(
      'https://wa.me/919876543210?text=',
    );
    expect(screen.getByText('No reviews yet')).toBeInTheDocument();
    expect(screen.queryByText(/experience/)).not.toBeInTheDocument();
    expect(screen.queryByRole('list', { name: 'Specializations' })).not.toBeInTheDocument();
  });

  it('offers the kinds people have added, and filters by one', async () => {
    const { user, router } = openApp('/restaurants', {
      'GET /places?type=restaurant&page=1': page([]),
      'GET /places/categories?type=restaurant': [
        200,
        {
          data: [
            { name: 'Biryani', count: 2 },
            { name: 'Bakery', count: 1 },
          ],
        },
      ],
      'GET /places?type=restaurant&category=Biryani&page=1': page([]),
    });
    await user.click(await screen.findByRole('button', { name: 'Biryani' }));
    expect(router.state.location.search).toBe('?category=Biryani');
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
  });

  it('says that a hotel is booked by phone, and what it has', async () => {
    openApp('/places/f1', place({ type: 'hotel', amenities: ['wifi', 'gone'] }));
    expect(await screen.findByText(/Nothing is booked or paid here/)).toBeInTheDocument();
    expect(screen.getByText('Wi-Fi')).toBeInTheDocument();
    expect(screen.queryByText('gone')).not.toBeInTheDocument();
  });

  it('sends a hotel with number prices, leaving empty ones out', async () => {
    const { user, router, sent } = openApp('/places/new?type=hotel', {
      ...as('user'),
      ...place({ isMine: true, ...pending }),
      'POST /places': [201, { data: { ...PLACE, isMine: true, ...pending } }],
    });
    await user.type(await screen.findByLabelText(/^Name/), 'Ravi Lodge');
    await user.type(screen.getByLabelText(/^Kind/), 'Lodge');
    await pressNext(user, 'Next: Rooms & Prices');
    await user.type(screen.getByLabelText(/^Rooms from, per night \(₹\)/), '900');
    await user.click(screen.getByRole('checkbox', { name: 'Wi-Fi' }));
    await user.click(screen.getByRole('checkbox', { name: 'Parking' }));
    await pressNext(user, 'Next: Location');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Kothapet');
    await user.type(screen.getByLabelText(/^Address/), 'Station Rd');
    await pressNext(user, 'Next: Photos');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/submissions/place/f1'));
    expect(sent('POST', '/places')).toEqual([
      {
        type: 'hotel',
        name: 'Ravi Lodge',
        category: 'Lodge',
        locality: 'Kothapet',
        priceFrom: 900,
        amenities: ['wifi', 'parking'],
        address: 'Station Rd',
        phone: '',
        hours: '',
        description: '',
        photoIds: [],
      },
    ]);
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument();
  });

  it('keeps the approval queue to admins', async () => {
    openApp('/review', as('user'));
    expect(await screen.findByText('This page is for administrators')).toBeInTheDocument();
  });
});
