import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;
const NINETY_DAYS = 90 * 24 * 60 * 60;

/** All there is news about: what is on in Tenali, and messages an administrator writes. Never what members do. */
export const NEWS_TYPES = Object.freeze(['event', 'offer', 'promotion', 'announcement']);
/** Why someone hears about an event again. An offer, promotion or announcement is only ever new. */
export const REASONS = Object.freeze(['new', 'changed', 'reminder']);

/**
 * One line in one person's notifications. Its words come from what it is about, so they are never out of date.
 * Later news about the same thing takes the place of the earlier line instead of piling up.
 */
const notificationSchema = new mongoose.Schema({
  userId: person,
  type: { type: String, enum: NEWS_TYPES, required: true },
  kind: { type: String, required: true }, // where it is stored: a key of content/kinds.js, or "announcement"
  targetId: { type: ObjectId, required: true },
  reason: { type: String, enum: REASONS, default: 'new' },
  at: { type: Date, required: true },
  isRead: { type: Boolean, default: false },
  /** When one of the person's own devices said that it showed the push message. */
  shownAt: Date,
});
notificationSchema.index({ userId: 1, type: 1, targetId: 1 }, { unique: true });
notificationSchema.index({ userId: 1, at: -1 });
notificationSchema.index({ targetId: 1 });
notificationSchema.index({ at: 1 }, { expireAfterSeconds: NINETY_DAYS });

export const Notification = mongoose.model('Notification', notificationSchema);
