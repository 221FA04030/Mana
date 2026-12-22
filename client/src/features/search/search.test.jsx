import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { sampleHome } from '../../test/homeFixture.js';
import { openApp } from '../../test/openApp.jsx';

const [, , SWIFT] = sampleHome().rides;
const group = (extra) => ({
  category: 'cars',
  kind: 'listing',
  isNamed: true,
  wanted: '',
  items: [SWIFT],
  hasMore: false,
  ...extra,
});
const answer = (q, ...data) => ({ [`GET /search?q=${q}`]: [200, { data }] });

describe('search', () => {
  it('shows results by category, with the named categories on top', async () => {
    openApp('/search?q=car', answer('car', group(), group({ category: 'bikes', items: [] })));
    const found = await screen.findByRole('region', { name: 'Cars for Rent' });
    expect(within(found).getByText('Suzuki Swift').closest('a')).toHaveAttribute('href', '/listings/r3');
    const chips = within(screen.getByRole('list', { name: 'Categories' })).getAllByRole('link');
    expect(chips.map((a) => a.getAttribute('href'))).toEqual(['/rentals?type=car', '/rentals?type=bike']);
    expect(screen.queryByRole('region', { name: 'Bikes for Rent' })).not.toBeInTheDocument();
  });

  it('opens the full list for the same words', async () => {
    openApp('/search?q=swift', answer('swift', group({ isNamed: false, wanted: 'swift', hasMore: true })));
    const all = await screen.findByRole('link', { name: 'See all in Cars for Rent' });
    expect(all).toHaveAttribute('href', '/rentals?type=car&q=swift');
  });

  it('says when nothing is found, and when search fails', async () => {
    openApp('/search?q=zzzz', answer('zzzz'));
    expect(await screen.findByText('Nothing found for "zzzz"')).toBeInTheDocument();
  });

  it('offers another try when search fails', async () => {
    openApp('/search?q=car', { 'GET /search?q=car': [400, { error: { code: 'X', message: 'Not now' } }] });
    expect(await screen.findByText("Search isn't available")).toBeInTheDocument();
  });
});
