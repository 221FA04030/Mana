import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { openApp } from '../../test/openApp.jsx';

const page = (data) => [200, { data, meta: { page: 1, hasMore: false } }];
const ad = { id: 'a1', placement: 'banner', title: 'New silks', subtitle: 'On Main Road', sponsored: true };
const LISTS = {
  'GET /events?page=1': page([]),
  'GET /promotions?page=1': page([]),
  'GET /promotions?placement=banner&page=1': page([ad]),
};

describe('Events & Promotions', () => {
  it('holds events, offers and advertisements, each leading to its own list', async () => {
    openApp('/promotions', LISTS);
    const ads = await screen.findByRole('region', { name: 'Advertisements' });
    expect((await within(ads).findByText('New silks')).closest('a')).toHaveAttribute('href', '/offers/a1');
    expect(await screen.findByText('No events coming up yet.')).toBeInTheDocument();
    const tabs = within(screen.getByRole('navigation', { name: 'Events & Promotions' }));
    expect(tabs.getAllByRole('link').map((a) => a.getAttribute('href'))).toEqual([
      '/events',
      '/offers',
      '/ads',
    ]);
  });

  it('asks what to create, and opens that form', async () => {
    const { user, router } = openApp('/promotions', LISTS);
    await user.click(await screen.findByRole('link', { name: 'Create Promotion' }));
    const forms = {
      'Post an Event': '/events/new',
      'Publish an Offer': '/offers/new',
      'Create an Advertisement': '/ads/new',
    };
    for (const [name, to] of Object.entries(forms))
      expect(await screen.findByRole('link', { name: new RegExp(name) })).toHaveAttribute('href', to);
    expect(router.state.location.pathname).toBe('/promotions/new');
  });
});
