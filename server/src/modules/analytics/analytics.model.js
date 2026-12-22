import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

const YEAR = 400 * 24 * 60 * 60;
const day = { type: String, required: true, match: /^\d{4}-\d\d-\d\d$/ }; // on Tenali's calendar

/** Someone used the site on a day. One row per person and day; it says nothing about what they did. */
const activeDaySchema = new mongoose.Schema({ day, userId: person, at: { type: Date, default: Date.now } });
activeDaySchema.index({ day: 1, userId: 1 }, { unique: true });
activeDaySchema.index({ userId: 1, day: -1 });
activeDaySchema.index({ at: 1 }, { expireAfterSeconds: YEAR });
export const ActiveDay = mongoose.model('ActiveDay', activeDaySchema);

export const COUNTED = Object.freeze(['login', 'search', 'feature', 'view']);
/**
 * How often something happened on a day, with nobody's name on it. `key` is the feature, or the id of what
 * was viewed. What people search for is not kept.
 */
const dayCountSchema = new mongoose.Schema({
  day,
  type: { type: String, enum: COUNTED, required: true },
  key: { type: String, default: '', maxlength: 40 },
  count: { type: Number, default: 0 },
  at: { type: Date, default: Date.now },
});
dayCountSchema.index({ day: 1, type: 1, key: 1 }, { unique: true });
dayCountSchema.index({ type: 1, day: 1 });
dayCountSchema.index({ at: 1 }, { expireAfterSeconds: YEAR });
export const DayCount = mongoose.model('DayCount', dayCountSchema);
