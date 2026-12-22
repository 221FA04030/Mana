/**
 * How an event, offer or advertisement shows in Home's hero. Set by admins only. Items stored before these
 * existed count as not featured, with priority 0.
 */
export const MAX_PRIORITY = 100;
export const heroFields = {
  isFeatured: { type: Boolean, default: false },
  carouselPriority: { type: Number, default: 0, min: 0, max: MAX_PRIORITY },
  /** Narrows when it is in the hero. Without them it is there for as long as it is live. */
  carouselFrom: Date,
  carouselUntil: Date,
};
