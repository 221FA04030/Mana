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
};

describe('Rentals', () => {
  it('shows both categories with their numbers, then the bikes or the cars', async () => {
    const { user, router } = openApp('/rentals', {
      ...COUNTS,
      'GET /listings?group=rental&available=true&page=1': page(ACTIVA, SWIFT),
      'GET /listings?type=bike&available=true&page=1': page(ACTIVA),
      'GET /listings?type=car&available=true&page=1': page(SWIFT),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Bike & Car Rentals' })).toBeInTheDocument();
    expect(screen.getByText('Rent reliable vehicles in Tenali')).toBeInTheDocument();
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
      'GET /listings?type=bike&available=true&page=1': page(ACTIVA),
      'GET /listings?type=bike&brand=Honda&available=true&page=1': page(ACTIVA),
      'GET /listings?type=bike&brand=Honda&duration=week&available=true&page=1': page(ACTIVA),
      'GET /listings?type=car&duration=week&available=true&page=1': page(SWIFT),
    });
    await user.click(await screen.findByRole('button', { name: 'Filters' }));
    expect(screen.queryByLabelText('Seats')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Scooter' })).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Brand'), 'Honda');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    await user.click(screen.getByRole('button', { name: 'Weekly' }));
    expect(router.state.location.search).toBe('?type=bike&brand=Honda&duration=week');
    expect(await screen.findByText('₹2,100')).toBeInTheDocument();
    await user.click(screen.getByRole('link', { name: /Cars/ }));
    expect(router.state.location.search).toBe('?type=car&duration=week');
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    expect(screen.getByLabelText('Seats')).toBeInTheDocument();
  });

  it.each([
    ['/bikes?q=activa&maxPrice=500', '?type=bike&q=activa&maxPrice=500'],
    ['/cars', '?type=car'],
  ])('sends the old address %s on', async (old, search) => {
    const { router } = openApp(old, {
      ...COUNTS,
      'GET /listings?type=bike&q=activa&maxPrice=500&available=true&page=1': page(ACTIVA),
      'GET /listings?type=car&available=true&page=1': page(SWIFT),
    });
    expect(await screen.findByRole('heading', { level: 1, name: 'Bike & Car Rentals' })).toBeInTheDocument();
    expect(router.state.location).toMatchObject({ pathname: '/rentals', search });
  });

  it('asks for a bike or a car before showing its form', async () => {
    const { user, router } = openApp('/rentals/new');
    await user.click(await screen.findByRole('link', { name: 'Rent out a bike' }));
    expect(router.state.location).toMatchObject({ pathname: '/listings/new', search: '?type=bike' });
    expect(await screen.findByLabelText(/^Brand/)).toBeInTheDocument();
    expect(screen.queryByLabelText(/^Seats/)).not.toBeInTheDocument();
  });
});

describe('managing rentals', () => {
  const row = (module, id, name) => ({
    ...{ id, name, module, kind: 'listing', status: 'pending', imageUrl: null, locality: 'Morrispet' },
    ...{ price: 350, available: true, reportCount: 0, owner: { id: 'u2', name: 'Lakshmi' } },
    createdAt: RENTAL.createdAt,
  });
  const bike = row('bikes', 'b1', 'Honda Activa');
  const car = row('cars', 'c1', 'Suzuki Swift');
  const numbers = { total: 9, available: 7, pending: 1, approved: 8, rejected: 0, hidden: 0 };
  const stats = { bike: numbers, car: { ...numbers, total: 4 } };
  const list = (...data) => [200, { data, meta: { page: 1, hasMore: false, total: data.length, stats } }];
  const staff = (permissions) => ({
    'GET /auth/me': [200, { data: { ...RAVI, role: 'admin', roleName: 'Admin', permissions } }],
    'GET /admin/summary': [200, { data: { waiting: 1, reports: 0, reviewing: 0 } }],
  });

  it('shows numbers for each category, and filters by category and status', async () => {
    const { user, router } = openApp('/rentals/manage', {
      ...staff(['bikes.view', 'cars.view']),
      'GET /admin/rentals': list(bike, car),
      'GET /admin/rentals?module=cars': list(car),
      'GET /admin/rentals?module=cars&status=pending': list(car),
    });
    const bikes = await screen.findByRole('region', { name: 'Bike Rentals' }, { timeout: 20_000 });
    expect(within(bikes).getByText('9')).toBeInTheDocument();
    expect(router.state.location.pathname).toBe('/admin/rentals');
    await user.selectOptions(screen.getByLabelText('Category'), 'Cars');
    await user.selectOptions(await screen.findByLabelText('Status'), 'Pending approvals');
    expect(router.state.location.search).toBe('?module=cars&status=pending');
    await waitFor(() => expect(screen.queryByText('Honda Activa')).not.toBeInTheDocument());
    expect((await screen.findAllByRole('link', { name: /Suzuki Swift/ }))[0]).toHaveAttribute(
      'href',
      '/admin/cars/c1',
    );
  }, 30_000);

  it('is only for administrators', async () => {
    openApp('/rentals/manage');
    expect(await screen.findByText('This page is for administrators')).toBeInTheDocument();
  });

  it('leads staff from a rental to its page in the dashboard', async () => {
    openApp('/listings/b1', {
      ...staff(['bikes.view', 'bikes.approve']),
      'GET /listings/b1': [200, { data: RENTAL }],
    });
    expect(await screen.findByText('₹2,100')).toBeInTheDocument();
    expect(screen.getByText('Admin: Waiting for approval')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Open in the dashboard' })).toHaveAttribute(
      'href',
      '/admin/bikes/b1',
    );
  });

  it('tells its owner why it was sent back', async () => {
    const mine = { ...RENTAL, isMine: true, status: 'rejected', reviewNote: 'Add a pickup place' };
    openApp('/listings/b1', { 'GET /listings/b1': [200, { data: mine }] });
    expect(await screen.findByText('Reason: Add a pickup place')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Mark as/ })).not.toBeInTheDocument();
    expect(screen.queryByText('Open in the dashboard')).not.toBeInTheDocument();
  });
});
