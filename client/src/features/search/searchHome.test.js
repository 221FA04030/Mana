import { describe, expect, it } from 'vitest';
import { sampleHome } from '../../../dev/sampleHome.js';
import { searchHome, toWords } from './searchHome.js';

const home = sampleHome();
const find = (q) => {
  const { modules, items } = searchHome(home, q);
  return { modules: modules.map((m) => m.key), items: items.map((i) => i.title) };
};

describe('searchHome', () => {
  it('drops filler words', () => expect(toWords('Best street food in Tenali')).toEqual(['street', 'food']));

  // The example searches from the product brief.
  it.each([
    ['Bike rental in Tenali', 'bikes', 'Honda Activa 6G'],
    ['House for rent', 'houses', 'Bright 2BHK Flat'],
    ['Best street food', 'streetfood', 'Babai Tiffins'],
    ['Electrician near me', 'services', 'Srinivas Electricals'],
    ['Upcoming events', 'events', 'Kuchipudi Evening'],
    ['second-hand', 'marketplace', 'Royal Enfield 350'],
  ])('%s', (query, module, title) => {
    const found = find(query);
    expect(found.modules).toContain(module);
    expect(found.items).toContain(title);
  });

  it('finds nothing for unknown or empty words', () => {
    expect(find('submarine')).toEqual({ modules: [], items: [] });
    expect(find('in the')).toEqual({ modules: [], items: [] });
  });
});
