import { fireEvent, screen, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp, RAVI } from '../../test/openApp.jsx';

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

  it('needs an approved business or event first', async () => {
    openApp('/offers/new', {
      ...signedIn,
      'GET /places/mine?page=1': page([]),
      'GET /events/mine?page=1': page([]),
    });
    expect(await screen.findByText('Add your business or event first')).toBeInTheDocument();
  });

  it('sends a banner for one of your live places', async () => {
    const { user, router, sent } = openApp('/offers/new', {
      ...signedIn,
      ...offer(),
      'GET /places/mine?page=1': places,
      'GET /events/mine?page=1': page([]),
      'POST /promotions': [201, { data: OFFER }],
    });
    const target = await screen.findByLabelText('What it is for');
    expect([...target.options].map((o) => o.text)).toEqual(['Sai Spice']);
    await user.selectOptions(screen.getByLabelText(/Where it shows/), 'banner');
    expect(screen.queryByLabelText('Code (optional)')).not.toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText('Colour'), 'Blue');
    await user.type(screen.getByLabelText('Title'), 'Grand opening');
    await user.type(screen.getByLabelText('Details'), 'Free sweets');
    fireEvent.change(screen.getByLabelText('First day'), { target: { value: '2099-12-01' } });
    fireEvent.change(screen.getByLabelText('Last day'), { target: { value: '2099-12-26' } });
    await user.click(screen.getByRole('button', { name: 'Send for approval' }));
    await waitFor(() => expect(router.state.location.pathname).toBe('/offers/o1'));
    expect(sent('POST', '/promotions')).toEqual([
      {
        placement: 'banner',
        targetType: 'place',
        targetId: 'f1',
        title: 'Grand opening',
        subtitle: 'Free sweets',
        tone: 'blue',
        startsAt: '2099-12-01',
        endsAt: '2099-12-26',
        photoIds: [],
      },
    ]);
  });
});
