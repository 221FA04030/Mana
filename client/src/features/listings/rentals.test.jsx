import { screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

const page = (...data) => [200, { data, meta: { page: 1, hasMore: false } }];
const ACTIVA = {
  id: 'b1',
  type: 'bike',
  name: 'Honda Activa',
  pricePerDay: 350,
  pricePerWeek: 2100,
  label: 'Available Now',
  note: 'Station road',
  status: 'active',
};
const SWIFT = {
  ...ACTIVA,
  id: 'c1',
  type: 'car',
  name: 'Suzuki Swift',
  pricePerDay: 1400,
  label: '5 Seater',
};
const COUNTS = { 'GET /listings/rentals/counts': [200, { data: { bike: 9, car: 7 } }] };
const RENTAL = {
  id: 'b1',
  type: 'bike',
  title: 'Honda Activa',
  description: '',
  price: 350,
  locality: 'Morrispet',
  address: '',
  status: 'pending',
  createdAt: new Date().toISOString(),
  photos: [],
  details: { available: true, brand: 'Honda', kind: 'scooter', pricePerWeek: 2100 },
  owner: { id: 'u2', name: 'Lakshmi', avatarUrl: null, locality: null },
  isMine: false,
  isSaved: false,
  review: { status: 'pending', note: null, version: '2026-12-22T10:00:00.000Z' },
};
const admin = { 'GET /auth/me': [200, { data: { ...RAVI, role: 'admin' } }] };

describe('Rentals', () => {
  it('shows both categories with their numbers, then the bikes or the cars', async () => {
    const { user, router } = openApp('/rentals', {
      ...COUNTS,
      'GET /listings?group=rental&page=1': page(ACTIVA, SWIFT),
      'GET /listings?type=bike&page=1': page(ACTIVA),
      'GET /listings?type=car&page=1': page(SWIFT),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Rentals' })).toBeInTheDocument();
    expect(screen.getByText('Find bikes and cars available for rent in Tenali.')).toBeInTheDocument();
    const categories = screen.getByRole('navigation', { name: 'Rental categories' });
    await user.click(await within(categories).findByRole('link', { name: /Bikes\s*9 available/ }));
    expect(router.state.location.search).toBe('?type=bike');
    await waitFor(() => expect(screen.queryByText('Suzuki Swift')).not.toBeInTheDocument());
    expect(screen.getByText('Honda Activa')).toBeInTheDocument();
    await user.click(within(categories).getByRole('link', { name: /Cars\s*7 available/ }));
    expect(await screen.findByText('Suzuki Swift')).toBeInTheDocument();
    expect(screen.queryByText('Honda Activa')).not.toBeInTheDocument();
  });

  it('offers only the filters of the category, and keeps the shared ones when it changes', async () => {
    const { user, router } = openApp('/rentals?type=bike', {
      ...COUNTS,
      'GET /listings?type=bike&page=1': page(ACTIVA),
      'GET /listings?type=bike&duration=week&brand=Honda&page=1': page(ACTIVA),
      'GET /listings?type=car&duration=week&page=1': page(SWIFT),
    });
    await user.click(await screen.findByText('Search and filter'));
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
    expect(
      within(screen.getByLabelText('Type')).getByRole('option', { name: 'Scooter' }),
    ).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Brand'), 'Honda');
    await user.selectOptions(screen.getByLabelText('Rent by the'), 'Week');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(router.state.location.search).toBe('?type=bike&duration=week&brand=Honda');
    expect(await screen.findByText('₹2,100/week')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Cars/ }));
    expect(router.state.location.search).toBe('?type=car&duration=week');
    expect(screen.getByLabelText('Seats')).toBeInTheDocument();
  });

  it.each([
    ['/bikes?q=activa&maxPrice=500', '?type=bike&q=activa&maxPrice=500'],
    ['/cars', '?type=car'],
  ])('sends the old address %s on', async (old, search) => {
    const { router } = openApp(old, {
      ...COUNTS,
      'GET /listings?type=bike&q=activa&maxPrice=500&page=1': page(ACTIVA),
      'GET /listings?type=car&page=1': page(SWIFT),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Rentals' })).toBeInTheDocument();
    expect(router.state.location).toMatchObject({ pathname: '/rentals', search });
  });

  it('asks for a bike or a car before showing its form', async () => {
    const { user, router } = openApp('/rentals/new');
    await user.click(await screen.findByRole('link', { name: 'Rent out a bike' }));
    expect(router.state.location).toMatchObject({ pathname: '/listings/new', search: '?type=bike' });
    expect(await screen.findByLabelText('Brand')).toBeInTheDocument();
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
  });
});

describe('managing rentals', () => {
  it('shows numbers for each category, and filters by category and status', async () => {
    const stats = { total: 9, available: 7, pending: 1, approved: 8, rejected: 0, hidden: 0 };
    const { user, router } = openApp('/rentals/manage', {
      ...admin,
      'GET /listings/rentals/stats': [200, { data: { bike: stats, car: { ...stats, total: 4 } } }],
      'GET /listings/rentals?page=1': page(ACTIVA, SWIFT),
      'GET /listings/rentals?type=car&page=1': page(SWIFT),
      'GET /listings/rentals?type=car&status=pending&page=1': page({ ...SWIFT, status: 'pending' }),
    });
    const bikes = await screen.findByRole('region', { name: 'Bikes in numbers' });
    expect(within(bikes).getByText('9')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: 'Cars' }));
    await user.click(screen.getByRole('link', { name: 'Pending approvals' }));
    expect(router.state.location.search).toBe('?type=car&status=pending');
    expect(await screen.findByText('Waiting for approval')).toBeInTheDocument();
  });

  it('is only for admins', async () => {
    openApp('/rentals/manage');
    expect(await screen.findByText('This page is for admins')).toBeInTheDocument();
  });

  it('approves a rental with the version that was read', async () => {
    const { user, sent } = openApp('/listings/b1', {
      ...admin,
      'GET /listings/b1': [200, { data: RENTAL }],
      'PATCH /listings/b1/review': [200, { data: RENTAL }],
    });
    expect(await screen.findByText('₹2,100')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Edit' })).toHaveAttribute('href', '/listings/b1/edit');
    await user.click(screen.getByRole('button', { name: 'Approve' }));
    await waitFor(() =>
      expect(sent('PATCH', '/listings/b1/review')).toEqual([
        { decision: 'approved', version: RENTAL.review.version },
      ]),
    );
  });

  it('tells its owner why it was sent back', async () => {
    openApp('/listings/b1', {
      'GET /listings/b1': [
        200,
        {
          data: {
            ...RENTAL,
            isMine: true,
            status: 'rejected',
            review: { ...RENTAL.review, status: 'rejected', note: 'Add a pickup place' },
          },
        },
      ],
    });
    expect(await screen.findByText('Reason: Add a pickup place')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mark as/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Approve' })).not.toBeInTheDocument();
  });
});
