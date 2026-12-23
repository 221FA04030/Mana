/**
 * The numbers a provider's own record keeps, so lists never have to read the reviews: how many there are of each
 * star, their count and sum, the likes, and when the last review came. Only engagement.service.js changes them.
 */
export const STARS = Object.freeze([5, 4, 3, 2, 1]);
export const starField = (rating) => `s${rating}`;

/** Fewer reviews than this say little: such a provider is still new, and is never called top rated. */
export const ENOUGH_REVIEWS = 5;
const TOP_RATING = 4.5;

/** One decimal, or null while nobody has reviewed them. ranking.js rounds the same way. */
export const averageOf = ({ reviewCount, reviewSum }) =>
  reviewCount > 0 ? Math.round((reviewSum / reviewCount) * 10) / 10 : null;

/** For cards. */
export const toStats = (d) => {
  const rating = averageOf(d);
  const ratingCount = d.reviewCount ?? 0;
  return {
    rating,
    ratingCount,
    likeCount: d.likeCount ?? 0,
    isTopRated: ratingCount >= ENOUGH_REVIEWS && rating >= TOP_RATING,
  };
};

/** For the provider's page: the same, with how many gave each number of stars. */
export const toSummary = (d) => ({
  ...toStats(d),
  stars: STARS.map((rating) => ({ rating, count: d.stars?.[starField(rating)] ?? 0 })),
});
