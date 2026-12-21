import { Link } from 'react-router-dom';
import { Photo } from '../../../components/Photo.jsx';
import { formatPrice, joinParts } from '../../../lib/format.js';
import { Empty, Loading, MoreLink, Section } from './Section.jsx';

const range = (...prices) => prices.filter(Boolean).map(formatPrice).join('–');

/** `id` is the list's name in the API's answer; `show` says how one item reads. */
const LISTS = [
  {
    id: 'marketplace',
    title: 'For sale',
    more: { '/marketplace': 'All items' },
    add: ['/listings/new?type=product', 'Sell something'],
    show: (i) => ({ name: i.title, note: i.locality, price: formatPrice(i.price) }),
  },
  {
    id: 'homes',
    title: 'Homes to rent',
    more: { '/houses': 'All homes' },
    add: ['/listings/new?type=house', 'List a home'],
    show: (i) => ({
      name: i.title,
      note: joinParts(i.tag, i.address),
      price: formatPrice(i.rentPerMonth),
      per: 'a month',
    }),
  },
  {
    id: 'rides',
    title: 'Bikes and cars',
    more: { '/bikes': 'Bikes', '/cars': 'Cars' },
    add: ['/listings/new?type=bike', 'List a vehicle'],
    show: (i) => ({
      name: i.name,
      note: joinParts(i.label, i.note),
      price: formatPrice(i.pricePerDay),
      per: 'a day',
    }),
  },
  {
    id: 'stays',
    title: 'Places to stay',
    more: { '/hotels': 'All hotels' },
    add: ['/places/new?type=hotel', 'Add a hotel'],
    page: '/places',
    show: (i) => ({ name: i.name, note: i.address, price: range(i.priceFrom, i.priceTo), per: 'a night' }),
  },
];
const MOST = 4;

/** The API lists bikes before cars; keeping up to two places for cars lets both show. */
function pick(items) {
  const cars = items.filter((item) => item.type === 'car').slice(0, 2);
  const others = items.filter((item) => item.type !== 'car');
  return [...others.slice(0, MOST - cars.length), ...cars];
}

function Item({ to, imageUrl, name, note, price, per }) {
  return (
    <Link to={to} className="group flex items-center gap-3 border-t border-border py-3">
      {imageUrl && <Photo src={imageUrl} icon="sell" tile="green" className="h-14 w-18 rounded-lg" />}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] font-bold group-hover:underline">{name}</span>
        <span className="block text-[13px] text-ink-muted">{note}</span>
      </span>
      {price && (
        <span className="shrink-0 text-right text-[15px] font-bold tabular-nums">
          {price}
          {per && <span className="block text-[12px] font-normal text-ink-muted">{per}</span>}
        </span>
      )}
    </Link>
  );
}

function List({ id, title, page = '/listings', more, add, show, items }) {
  return (
    <div id={`sec-${id}`}>
      <div className="flex items-center justify-between gap-3">
        <h3 className="font-display text-[20px] font-bold">{title}</h3>
        <span className="flex gap-4">
          {Object.entries(more).map(([to, label]) => (
            <MoreLink key={to} to={to}>
              {label}
            </MoreLink>
          ))}
        </span>
      </div>
      {!items && <Loading className="h-60" />}
      {items?.length === 0 && (
        <Empty to={add[0]} action={add[1]}>
          Nothing here yet.
        </Empty>
      )}
      <ul>
        {items &&
          pick(items).map((item) => (
            <li key={item.id}>
              <Item to={`${page}/${item.id}`} imageUrl={item.imageUrl} {...show(item)} />
            </li>
          ))}
      </ul>
    </div>
  );
}

export const BuyAndRent = ({ home }) => (
  <Section id="sec-more" title="Explore more" more={{ to: '/explore', label: 'All categories' }}>
    <div className="grid gap-x-12 gap-y-10 md:grid-cols-2">
      {LISTS.map((list) => (
        <List key={list.id} {...list} items={home?.[list.id]} />
      ))}
    </div>
  </Section>
);
