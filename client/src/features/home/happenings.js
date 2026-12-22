import { formatDates, formatPrice, formatShortDay } from '../../lib/format.js';

/** Our own pictures, only for something whose own words say that is what it shows. */
const PICTURES = [
  ['sankranti-event', /\b(jathara|sankranti|festival|fair|mela|exhibition)\b/i],
  ['biryani-offer', /\bbiryani\b/i],
  ['theatre-news', /\b(cinema|theatre|theater|movie)\b/i],
];
const pictureFor = (words) => PICTURES.find(([, about]) => about.test(words))?.[0];

/** What people add a photo to is shown first; the lists are already in the order the server wants. */
const pick = (list = []) => list.find(({ imageUrl }) => imageUrl) ?? list[0];

function eventCard(events) {
  const event = pick(events);
  const look = { kind: 'Event', metaIcon: 'event', icon: 'celebration', tile: 'amber' };
  if (!event)
    return {
      ...look,
      to: '/events',
      title: 'Events in Tenali',
      meta: 'None yet',
      picture: 'sankranti-event',
    };
  return {
    ...look,
    to: `/events/${event.id}`,
    title: event.name,
    meta: formatDates(event.startsAt, event.endsAt),
    imageUrl: event.imageUrl,
    picture: event.imageUrl ? undefined : pictureFor(event.name),
  };
}

function saving({ discountPercent, offerPrice, endsAt, subtitle }) {
  if (discountPercent) return `${discountPercent}% off`;
  if (offerPrice != null) return offerPrice === 0 ? 'Free' : `Now ${formatPrice(offerPrice)}`;
  return endsAt ? `Until ${formatShortDay(endsAt)}` : subtitle;
}

function offerCard(offers) {
  const offer = pick(offers);
  const look = { kind: 'Offer', metaIcon: 'percent', icon: 'sell', tile: 'green' };
  if (!offer)
    return {
      ...look,
      to: '/offers',
      title: 'Offers from local shops',
      meta: 'None yet',
      picture: 'biryani-offer',
    };
  return {
    ...look,
    to: `/offers/${offer.id}`,
    title: offer.title,
    meta: saving(offer),
    imageUrl: offer.imageUrl,
    picture: offer.imageUrl ? undefined : pictureFor(offer.title),
  };
}

/** The site has no newsroom: this is what someone in town posted last, so it is an update and not news. */
function updateCard(posts) {
  const post = pick(posts);
  const look = { kind: 'Update', metaIcon: 'location_on', icon: 'forum_fill', tile: 'blue' };
  if (!post)
    return {
      ...look,
      to: '/community',
      title: 'Updates from your town',
      meta: 'None yet',
      picture: 'theatre-news',
    };
  return {
    ...look,
    to: `/posts/${post.id}`,
    title: post.text,
    meta: post.locality ?? 'Tenali',
    imageUrl: post.imageUrl,
    picture: post.imageUrl ? undefined : pictureFor(post.text),
  };
}

/** Home's three cards. With nothing published the card says so and leads to the page for it. */
export const happenings = ({ events, offers, community }, off = []) =>
  [
    !off.includes('events') && eventCard(events),
    !off.includes('offers') && offerCard(offers),
    !off.includes('community') && updateCard(community),
  ].filter(Boolean);
