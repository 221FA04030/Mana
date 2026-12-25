/**
 * What each category holds and the everyday words people use for it ("scooty", "plumber").
 * A search word that names the category need not appear in the item: "bike rental" finds an Activa.
 */
const of = (key, kind, filter, words) => ({ key, kind, filter, words });

export const CATEGORIES = [
  of('community', 'post', {}, 'community posts news photos'),
  of('marketplace', 'listing', { type: 'product' }, 'buy sell second hand used'),
  of('bikes', 'listing', { type: 'bike' }, 'bike rentals scooter scooty motorcycle rent ride'),
  of('cars', 'listing', { type: 'car' }, 'car rentals taxi cab self drive rent ride'),
  of('houses', 'listing', { type: 'house' }, 'house rentals flat room hostel pg bhk rent home'),
  of('streetfood', 'stall', {}, 'street food snacks stall'),
  of('restaurants', 'place', { type: 'restaurant' }, 'restaurants dining food'),
  of('hotels', 'place', { type: 'hotel' }, 'hotels lodge stay room accommodation'),
  of('jobs', 'job', {}, 'jobs vacancy vacancies hiring career employment'),
  of('events', 'event', {}, 'events programme'),
  of('services', 'place', { type: 'service' }, 'services repair'),
  of('businesses', 'place', { type: 'business' }, 'businesses shop store'),
  of('offers', 'promotion', { placement: 'offer' }, 'offers deal discount coupon sale'),
  of('ads', 'promotion', { placement: 'banner' }, 'advertisements ads promotions'),
];
