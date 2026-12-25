/** Turns the content files into complete records. Pure: the same `now` always gives the same records. */
import { createHash } from 'node:crypto';
import mongoose from 'mongoose';
import { REVIEW } from '../../src/db/fields.js';
import { Event } from '../../src/modules/events/event.model.js';
import { Favourite } from '../../src/modules/favourites/favourite.model.js';
import { Job, MONTHS_PAY } from '../../src/modules/jobs/job.model.js';
import { Bike, Car, House, Product } from '../../src/modules/listings/listing.model.js';
import { Notification } from '../../src/modules/notifications/notification.model.js';
import { Place } from '../../src/modules/places/place.model.js';
import { Comment } from '../../src/modules/posts/comment.model.js';
import { Post } from '../../src/modules/posts/post.model.js';
import { PostLike } from '../../src/modules/posts/postLike.model.js';
import { Promotion } from '../../src/modules/promotions/promotion.model.js';
import { Report } from '../../src/modules/reports/report.model.js';
import { toStallDoc } from '../../src/modules/streetfood/moveOldStalls.js';
import { StreetFoodListing } from '../../src/modules/streetfood/streetFood.model.js';
import { User } from '../../src/modules/users/user.model.js';
import { eventDetails, listingDetails, placeDetails, postDetails } from './content/details.js';
import { EVENT_ROWS } from './content/events.js';
import { JOBS } from './content/jobs.js';
import { LISTINGS } from './content/listings.js';
import { NEWS, NEWS_AUTHOR } from './content/news.js';
import { PROMOTION_ROWS } from './content/offers.js';
import { PEOPLE } from './content/people.js';
import { PLACES } from './content/places.js';
import { HIDDEN_POST, POSTS } from './content/posts.js';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const INDIA_AHEAD = 5.5 * HOUR;
const LISTING_MODELS = { product: Product, bike: Bike, car: Car, house: House };
const MODULE_OF_PLACE = {
  restaurant: 'restaurants',
  hotel: 'hotels',
  service: 'services',
  business: 'businesses',
};
/** Reserved for no one: +91 00000 000xx cannot be dialled, so a visitor never calls a stranger. */
const phone = (i) => `+9100000000${String(i % 100).padStart(2, '0')}`;

/** Street food was a type of place once, and keeps the ids it had then. */
const ID_KIND = { stall: 'place' };
/** The same key always gets the same id, so seeding again updates a record instead of adding another. */
export const idOf = (kind, key) =>
  new mongoose.Types.ObjectId(
    createHash('sha256')
      .update(`mana-demo/${ID_KIND[kind] ?? kind}/${key}`)
      .digest('hex')
      .slice(0, 24),
  );

const FEATURES = {
  product: 'Buy & Sell',
  bike: 'Bike rentals',
  car: 'Car rentals',
  house: 'House rentals',
  restaurant: 'Restaurants',
  hotel: 'Hotels',
  service: 'Services',
  business: 'Local businesses',
};
const KINDS = {
  stall: 'Street food',
  job: 'Jobs',
  user: 'People',
  event: 'Events',
  promotion: 'Offers & ads',
  post: 'Community posts',
};
const featureOf = (kind, doc, key) =>
  key.startsWith('news-') ? 'Demo news (as posts)' : (KINDS[kind] ?? FEATURES[doc.type]);

/** Photos sit in their owner's own folder, as if uploaded on the site, so editing and deleting work. */
const photosOf = (purpose, owner, key, names = []) =>
  names.map((photo) => ({ id: `mana/${purpose}/${idOf('user', owner)}/demo-${key}-${photo}`, photo }));

const midnight = (now, days) => Math.floor((now + INDIA_AHEAD) / DAY) * DAY - INDIA_AHEAD + days * DAY;

/** Days from today, or the next [month, day] that is still to come. */
function dayOf(now, when) {
  if (typeof when === 'number') return midnight(now, when);
  const [month, day] = when;
  const today = midnight(now, 0);
  const year = new Date(now + INDIA_AHEAD).getUTCFullYear();
  const inYear = (y) => Date.UTC(y, month - 1, day) - INDIA_AHEAD;
  return inYear(year) > today ? inYear(year) : inYear(year + 1);
}

/**
 * Every record to write: [{ Model, key, doc }]. `key` finds an earlier copy; it follows each
 * collection's unique index, so a like somebody gave by hand is updated, not doubled.
 */
export function buildDemo({ now = Date.now(), passwordHash, withPhotos = true }) {
  const records = [];
  const photos = [];
  /** `feature` is what the seed's summary calls it. */
  const add = (Model, key, doc, feature) => records.push({ Model, key, doc, feature });
  const ago = (ms) => new Date(now - ms);
  const userId = (name) => {
    if (!PEOPLE[name]) throw new Error(`There is no demo person called "${name}".`);
    return idOf('user', name);
  };
  const withIds = (purpose, owner, key, names) => {
    if (!withPhotos) return [];
    const found = photosOf(purpose, owner, key, names);
    photos.push(...found);
    return found.map(({ id }) => id);
  };
  const addContent = (Model, kind, key, doc) => {
    const _id = idOf(kind, key);
    add(Model, { _id }, { _id, ...doc, isSample: true }, featureOf(kind, doc, key));
    return _id;
  };

  Object.entries(PEOPLE).forEach(([key, [name, role, locality, mailbox]], i) => {
    const joined = key === 'newcomer' ? ago(HOUR) : ago((200 - i * 6) * DAY);
    addContent(User, 'user', key, {
      name,
      role,
      email: `${mailbox}@sample.invalid`,
      passwordHash,
      locality: locality ?? undefined,
      createdAt: joined,
      updatedAt: joined,
    });
  });

  const placeByKey = new Map();
  PLACES.forEach(({ key, owner, rating, photos: names, status = REVIEW.APPROVED, ...fields }, i) => {
    const createdAt = ago(DAY + i * 17 * HOUR);
    const [ratingAverage, ratingCount] = rating ?? [undefined, 0];
    placeByKey.set(key, { owner, status, type: fields.type });
    if (fields.type === 'street-food') {
      const stall = toStallDoc({ ...fields, ...placeDetails({ key }), name: fields.name });
      addContent(StreetFoodListing, 'stall', key, {
        ...stall,
        ownerId: userId(owner),
        phone: phone(i),
        ratingAverage,
        ratingCount,
        photoIds: withIds('stall', owner, key, names),
        status,
        createdAt,
        updatedAt: createdAt,
      });
      return;
    }
    addContent(Place, 'place', key, {
      ...fields,
      ...placeDetails({ key }),
      knownFor: fields.knownFor ?? undefined,
      address: fields.address ?? undefined,
      ownerId: userId(owner),
      phone: phone(i),
      ratingAverage,
      ratingCount,
      photoIds: withIds('place', owner, key, names),
      status,
      createdAt,
      updatedAt: createdAt,
    });
  });

  JOBS.forEach(({ key, owner, salary, link, lastDay, ...fields }, i) => {
    const createdAt = ago(5 * HOUR + i * 19 * HOUR);
    const [salaryFrom, salaryTo, salaryPer] = salary;
    addContent(Job, 'job', key, {
      ...fields,
      salaryFrom,
      salaryTo,
      salaryPer,
      salaryMonthly: Math.round((salaryTo ?? salaryFrom) * MONTHS_PAY[salaryPer]),
      ownerId: userId(owner),
      phone: phone(i),
      applyBy: link ? 'link' : 'mana',
      applyUrl: link,
      deadline: lastDay && new Date(midnight(now, lastDay + 1) - 1),
      photoIds: [],
      status: REVIEW.APPROVED,
      createdAt,
      updatedAt: createdAt,
    });
  });

  LISTINGS.forEach(({ key, owner, photos: names, status = 'active', ...fields }, i) => {
    const createdAt = ago(3 * HOUR + i * 9 * HOUR);
    addContent(LISTING_MODELS[fields.type], 'listing', key, {
      ...fields,
      ...listingDetails({ key, type: fields.type }),
      ownerId: userId(owner),
      phone: phone(i),
      photoIds: withIds('listing', owner, key, names),
      status,
      createdAt,
      updatedAt: createdAt,
    });
  });

  const eventByKey = new Map();
  EVENT_ROWS.forEach((row, i) => {
    const {
      key,
      owner,
      when,
      hour,
      length,
      photos: names,
      online,
      status = REVIEW.APPROVED,
      ...fields
    } = row;
    const startsAt = new Date(dayOf(now, when) + hour * HOUR);
    const createdAt = new Date(Math.min(now - (i + 2) * 11 * HOUR, startsAt.getTime() - 10 * DAY));
    eventByKey.set(key, { owner, status });
    addContent(Event, 'event', key, {
      ...fields,
      ...eventDetails({ key }),
      ownerId: userId(owner),
      startsAt,
      endsAt: new Date(startsAt.getTime() + length * HOUR),
      registrationUrl: online ? `https://example.com/tenali/${key}` : undefined,
      phone: phone(i),
      photoIds: withIds('event', owner, key, names),
      status,
      createdAt,
      updatedAt: createdAt,
    });
  });

  PROMOTION_ROWS.forEach((row, i) => {
    const { key, target, from = -((i % 7) + 1), until, status = REVIEW.APPROVED, ...fields } = row;
    const [targetType, targetKey] = target.split(':');
    const found = (targetType === 'place' ? placeByKey : eventByKey).get(targetKey);
    if (found?.status !== REVIEW.APPROVED) throw new Error(`Promotion "${key}" needs an approved ${target}.`);
    const source = targetType === 'place' ? PLACES : EVENT_ROWS;
    const createdAt = new Date(Math.min(now - HOUR, midnight(now, from)) - (i + 1) * HOUR);
    addContent(Promotion, 'promotion', key, {
      ...fields,
      ownerId: userId(found.owner),
      targetType,
      targetId: idOf(targetType, targetKey),
      module: targetType === 'event' ? 'events' : MODULE_OF_PLACE[found.type],
      sponsored: true, // as the API marks everything a business promotes
      photoIds: withIds(
        'promotion',
        found.owner,
        key,
        source.find((item) => item.key === targetKey).photos.slice(0, 1),
      ),
      startsAt: new Date(midnight(now, from)),
      endsAt: new Date(midnight(now, until + 1) - 1),
      status,
      createdAt,
      updatedAt: createdAt,
    });
  });

  const everyone = Object.keys(PEOPLE).filter((key) => !['admin', 'newcomer', NEWS_AUTHOR].includes(key));
  const addPost = (key, createdAt, row, i, status = 'published') => {
    const [author, locality, text, names, likes, comments] = row;
    const _id = addContent(Post, 'post', key, {
      authorId: userId(author),
      locality,
      text,
      ...(key.startsWith('news-') ? { topic: 'update' } : postDetails(key.slice('post-'.length))),
      photoIds: withIds('post', author, key, names),
      likeCount: likes,
      commentCount: comments.length,
      status,
      createdAt,
      updatedAt: createdAt,
    });
    // Different neighbours like each post, never its author.
    const fans = everyone.filter((name) => name !== author);
    for (let n = 0; n < likes; n += 1) {
      const like = { postId: _id, userId: userId(fans[(i * 5 + n) % fans.length]) };
      add(PostLike, like, like, 'Likes');
    }
    comments.forEach(([name, words], n) => {
      const at = new Date(createdAt.getTime() + ((n + 1) * (now - createdAt)) / (comments.length + 1));
      const commentId = idOf('comment', `${key}-${n}`);
      add(
        Comment,
        { _id: commentId },
        {
          _id: commentId,
          postId: _id,
          authorId: userId(name),
          text: words,
          createdAt: at,
          updatedAt: at,
        },
        'Comments',
      );
    });
    return _id;
  };
  const postIds = [...POSTS, HIDDEN_POST].map((row, i) =>
    addPost(
      `post-${i}`,
      ago(25 * MINUTE + i * i * 40 * MINUTE + i * HOUR),
      row,
      i,
      i === POSTS.length ? 'hidden' : 'published',
    ),
  );
  // One every two days or so, between the neighbours' posts.
  NEWS.forEach((row, n) => addPost(`news-${n}`, ago((n * 44 + 7) * HOUR), [NEWS_AUTHOR, ...row], n));

  const save = (name, kind, key, daysAgo) => {
    const saved = { userId: userId(name), targetId: idOf(kind, key) };
    add(Favourite, saved, { ...saved, kind, createdAt: ago(daysAgo * DAY) }, 'Saved items');
  };
  const SAVED = {
    user: [
      ['stall', 'idli-amma'],
      ['place', 'spice-courtyard'],
      ['place', 'akshara-books'],
      ['place', 'cool-care'],
      ['listing', 'laptop-i5'],
      ['listing', 'activa'],
      ['listing', 'flat-2bhk'],
      ['event', 'kuchipudi'],
      ['event', 'book-fair'],
      ['event', 'badminton-cup'],
    ],
    owner: [
      ['listing', 'dslr'],
      ['place', 'bloom-decor'],
      ['event', 'womens-day'],
    ],
    anusha: [
      ['place', 'pustakam'],
      ['event', 'pottery-day'],
      ['listing', 'veena-old'],
    ],
    teja: [
      ['listing', 'dslr'],
      ['event', 'hackathon'],
      ['stall', 'night-noodles'],
    ],
    lavanya: [
      ['place', 'glow-studio'],
      ['place', 'silk-story'],
      ['listing', 'kanchi-saree'],
    ],
    arjun: [
      ['listing', 'himalayan'],
      ['event', 'republic-run'],
    ],
    fatima: [
      ['place', 'kuttu-tailors'],
      ['listing', 'sewing'],
    ],
  };
  for (const [name, list] of Object.entries(SAVED)) {
    list.forEach(([kind, key], n) => save(name, kind, key, n + 1));
  }

  const notify = (name, type, kind, targetId, hoursAgo, more) => {
    const key = { userId: userId(name), type, targetId };
    add(Notification, key, { ...key, kind, at: ago(hoursAgo * HOUR), ...more }, 'Notifications');
  };
  const from = (...names) => ({ actorIds: names.map(userId) });
  const userPosts = POSTS.flatMap(([author], i) => (author === 'user' ? [postIds[i]] : []));
  notify('user', 'like', 'post', userPosts[0], 1, from('teja', 'gopi', 'swathi'));
  notify('user', 'comment', 'post', userPosts[0], 2, from('teja', 'jyothi'));
  notify('user', 'comment', 'post', userPosts[1], 30, { ...from('meena', 'imran'), isRead: true });
  notify('user', 'decision', 'place', idOf('place', 'sent-back'), 26, {
    outcome: 'rejected',
    note: PLACES.find(({ key }) => key === 'sent-back').reviewNote,
  });
  notify('user', 'decision', 'event', idOf('event', 'back-trip'), 50, {
    outcome: 'rejected',
    note: EVENT_ROWS.find(({ key }) => key === 'back-trip').reviewNote,
    isRead: true,
  });
  notify('owner', 'decision', 'place', idOf('place', 'swarna-jewels'), 20, { outcome: 'approved' });
  notify('owner', 'decision', 'event', idOf('event', 'food-carnival'), 44, {
    outcome: 'approved',
    isRead: true,
  });
  notify('owner', 'comment', 'post', postIds[5], 5, from('meena'));
  notify('ravi', 'decision', 'place', idOf('place', 'hidden-shop'), 70, {
    outcome: 'hidden',
    note: PLACES.find(({ key }) => key === 'hidden-shop').reviewNote,
  });
  notify('ravi', 'decision', 'post', postIds.at(-1), 90, {
    outcome: 'hidden',
    note: 'This looks like a scam.',
  });

  const report = (name, kind, key, reason, note, hoursAgo, status = 'open') => {
    const targetId = idOf(kind, key);
    const about = { reporterId: userId(name), targetId };
    const at = ago(hoursAgo * HOUR);
    add(
      Report,
      about,
      { ...about, kind, reason, note, status, createdAt: at, updatedAt: at },
      'Reports for admins',
    );
  };
  report('arjun', 'listing', 'bat-willow', 'wrong', 'The size in the photo does not match the text.', 6);
  report('lavanya', 'listing', 'bat-willow', 'other', 'I think this is already sold.', 4);
  report('fatima', 'place', 'pizza-lane', 'wrong', 'They close at 10 PM now, not 11.', 20);
  report('sandeep', 'post', 'post-24', 'spam', undefined, 9);
  report('arjun', 'place', 'hidden-shop', 'scam', 'Nobody ever gets a prize.', 80, 'closed');
  report('sandeep', 'listing', 'hidden-phone', 'scam', 'Asks for money first.', 75, 'closed');

  return { records, photos };
}
