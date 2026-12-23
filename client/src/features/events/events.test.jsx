import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';
import { pressNext } from '../../test/walk.js';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const EVENT = {
  id: 'e1',
  name: 'Coding Day',
  description: null,
  startsAt: '2099-12-26T12:30:00.000Z',
  endsAt: '2099-12-26T15:30:00.000Z',
  venue: 'Town Hall',
  locality: 'Gandhi Chowk',
  price: 0,
  registrationUrl: 'https://forms.gle/abc',
  phone: null,
  photos: [],
  isMine: false,
  review: null,
};
const signedIn = { 'GET /auth/me': [200, { data: RAVI }] };
const event = (extra) => ({ 'GET /events/e1': [200, { data: { ...EVENT, ...extra } }] });

describe('events', () => {
  it('filters by day and entry', async () => {
    const { user } = openApp('/events', {
      'GET /events?page=1': page([EVENT]),
      'GET /events?when=week&page=1': page([EVENT]),
      'GET /events?when=week&price=free&page=1': page([]),
    });
    expect((await screen.findByText('Coding Day')).closest('a')).toHaveAttribute('href', '/events/e1');
    await user.click(screen.getByRole('button', { name: 'Next 7 days' }));
    await user.click(screen.getByRole('button', { name: 'Filters' }));
    await user.selectOptions(screen.getByLabelText('Entry'), 'Free');
    await user.click(screen.getByRole('button', { name: 'Show results' }));
    expect(await screen.findByText('Nothing matches these filters')).toBeInTheDocument();
  });

  it('shows Tenali time, the entry fee and where to register', async () => {
    openApp('/events/e1', event());
    expect(await screen.findByText('Sat, 26 Dec 2099, 6:00 PM to 9:00 PM')).toBeInTheDocument();
    expect(screen.getByText('Free')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Register' })).toHaveAttribute('href', 'https://forms.gle/abc');
    expect(screen.getByText('Opens forms.gle')).toBeInTheDocument();
  });

  it('stops taking registrations when it is over', async () => {
    openApp('/events/e1', event({ startsAt: '2020-01-01T10:00:00Z', endsAt: '2020-01-01T12:00:00Z' }));
    expect(await screen.findByText('This event has ended.')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Register' })).not.toBeInTheDocument();
  });

  it('sends the times as Tenali times, and no price when it is not decided', async () => {
    const { user, router, sent } = openApp('/events/new', {
      ...signedIn,
      ...event({ isMine: true, review: { status: 'pending', note: null, version: 'v' } }),
      'POST /events': [201, { data: EVENT }],
    });
    await user.type(await screen.findByLabelText(/^Event name/), 'Coding Day');
    await pressNext(user, 'Next: Date & Venue');
    fireEvent.change(screen.getByLabelText(/^Starts/), { target: { value: '2099-12-26T18:00' } });
    fireEvent.change(screen.getByLabelText(/^Ends/), { target: { value: '2099-12-26T21:00' } });
    await user.type(screen.getByLabelText(/^Venue/), 'Town Hall');
    await user.selectOptions(screen.getByLabelText(/^Locality/), 'Gandhi Chowk');
    await pressNext(user, 'Next: Entry');
    await pressNext(user, 'Next: Photos');
    await pressNext(user, 'Send for approval');
    await waitFor(() => expect(router.state.location.pathname).toBe('/events/e1'));
    const [body] = sent('POST', '/events');
    expect(body).toMatchObject({
      startsAt: '2099-12-26T18:00:00+05:30',
      endsAt: '2099-12-26T21:00:00+05:30',
      photoIds: [],
    });
    expect(body).not.toHaveProperty('price');
  });

  it('fills in the current times when editing', async () => {
    openApp('/events/e1/edit', { ...signedIn, ...event({ isMine: true }) });
    expect(await screen.findByLabelText(/^Starts/)).toHaveValue('2099-12-26T18:00');
    expect(screen.getByLabelText(/^Entry fee \(₹\)/)).toHaveValue(0);
  });
});
