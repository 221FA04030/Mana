import { DayCount } from '../analytics/analytics.model.js';
import { Favourite } from '../favourites/favourite.model.js';
import { Notification } from '../notifications/notification.model.js';
import { Place } from '../places/place.model.js';
import { Promotion } from '../promotions/promotion.model.js';
import { Report } from '../reports/report.model.js';
import { MOST_ITEMS, StreetFoodListing } from './streetFood.model.js';

/** Where the originals stay, whole, in case anything has to be looked up. */
const ARCHIVE = 'places_moved_to_street_food';

/** What people used to type as the kind of food. The first that fits counts. */
const CATEGORY_WORDS = [
  ['pani_puri', /pani\s*-?\s*puri|golgappa/i],
  ['biryani', /biry?ani/i],
  ['shawarma', /sh[ao]warma/i],
  ['momos', /momo/i],
  ['ice_cream', /ice\s*-?\s*cream|kulfi/i],
  ['juice', /juice|sugar\s*cane|lassi|sharbat|soda|beverage/i],
  ['tea_coffee', /\b(tea|chai|coffee|kaapi)\b/i],
  ['sweets', /sweet|jalebi|mithai|dessert/i],
  ['tiffins', /tiffin/i],
  ['dosa_idli', /dosa|idl[iy]/i],
  ['chaat_snacks', /cha+t\b|snack|bajji|punugulu|samosa|vada|garelu/i],
];
export const categoryOf = (...words) => {
  for (const text of words.filter(Boolean)) {
    const found = CATEGORY_WORDS.find(([, pattern]) => pattern.test(text));
    if (found) return found[0];
  }
  return 'other';
};

/** "Egg biryani ₹80" is a dish and its price; a line without one is just a dish. */
export function toItems(menu = '', knownFor) {
  const items = menu
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const [, name, price] = line.match(/^(.*?)[\s,:-]*(?:₹|\bRs\.?)\s*(\d[\d,]*)\s*(?:\/-)?$/i) ?? [];
      const amount = Number(price?.replace(/,/g, ''));
      return name && amount ? { name: name.slice(0, 80), price: amount } : { name: line.slice(0, 80) };
    });
  const isListed = items.some(({ name }) => name.toLowerCase().includes(knownFor?.toLowerCase()));
  if (knownFor && !isListed) items.unshift({ name: knownFor });
  return items.slice(0, MOST_ITEMS);
}

export function toStallDoc({ category, knownFor, menu, locality, address, ...kept }) {
  const old = 'type amenities experienceYears reviewCount reviewSum stars likeCount lastReviewAt __v'.split(
    ' ',
  );
  return {
    ...Object.fromEntries(Object.entries(kept).filter(([name]) => !old.includes(name))),
    category: categoryOf(category, knownFor, kept.name),
    items: toItems(menu, knownFor),
    locality,
    address: address ?? locality,
  };
}

/**
 * Street food used to be a type of place. This moves what people added then to its own collection, with the same
 * ids, dates, photos and approval, and points everything that mentions it there. The originals are kept in an
 * archive. Safe to run at every start: a place that has moved is not there to move again.
 */
export async function moveOldStalls() {
  const old = await Place.collection.find({ type: 'street-food' }).toArray();
  for (const place of old) {
    const { _id } = place;
    await StreetFoodListing.collection.updateOne(
      { _id },
      { $setOnInsert: toStallDoc(place) },
      { upsert: true },
    );
    await Place.db.collection(ARCHIVE).replaceOne({ _id }, place, { upsert: true });
    await Promise.all([
      ...[Favourite, Notification, Report].map((Model) =>
        Model.collection.updateMany({ targetId: _id, kind: 'place' }, { $set: { kind: 'stall' } }),
      ),
      Promotion.collection.updateMany(
        { targetId: _id, targetType: 'place' },
        { $set: { targetType: 'stall' } },
      ),
      DayCount.collection.updateMany({ key: `place:${_id}` }, { $set: { key: `stall:${_id}` } }),
    ]);
    await Place.collection.deleteOne({ _id });
  }
  return old.length;
}
