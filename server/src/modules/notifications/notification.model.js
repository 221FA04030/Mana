import mongoose from 'mongoose';
import { person, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;
const NINETY_DAYS = 90 * 24 * 60 * 60;

export const OUTCOMES = Object.freeze(['approved', 'rejected', 'hidden', 'restored']);

/** News for one person about one thing they published. Repeats update it instead of piling up. */
const notificationSchema = new mongoose.Schema({
  userId: person,
  type: {
    type: String,
    enum: ['like', 'comment', 'application', 'decision', 'announcement'],
    required: true,
  },
  kind: { type: String, required: true },
  targetId: { type: ObjectId, required: true },
  /** Who liked, commented or applied since it was last read, latest last. A decision names nobody. */
  actorIds: { type: [ObjectId], default: [] },
  outcome: { type: String, enum: OUTCOMES },
  note: text(300),
  at: { type: Date, required: true },
  isRead: { type: Boolean, default: false },
});
notificationSchema.index({ userId: 1, type: 1, targetId: 1 }, { unique: true });
notificationSchema.index({ userId: 1, at: -1 });
notificationSchema.index({ targetId: 1 });
notificationSchema.index({ at: 1 }, { expireAfterSeconds: NINETY_DAYS });

export const Notification = mongoose.model('Notification', notificationSchema);
