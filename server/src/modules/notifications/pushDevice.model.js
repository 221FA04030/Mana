import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

/** A browser, or the Android app on a phone, that may show push messages. It belongs to one sign-in: when that ends, nothing more goes there. */
const pushDeviceSchema = new mongoose.Schema(
  {
    userId: person,
    sessionId: { type: mongoose.Schema.Types.ObjectId, required: true },
    fcmToken: { type: String, required: true, unique: true, maxlength: 4096 },
    /** The app is sent what Android shows by itself, a browser what push-sw.js shows. */
    app: { type: String, enum: ['web', 'android'], default: 'web' },
    platform: { type: String, trim: true, maxlength: 60 },
    language: { type: String, enum: ['en', 'te'], default: 'en' },
    enabled: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: 'lastUpdated' } },
);
pushDeviceSchema.index({ userId: 1, lastUpdated: -1 });

export const PushDevice = mongoose.model('PushDevice', pushDeviceSchema);

const MOST_EACH = 10;

/** Adds this browser, or moves it to whoever is signed in on it now. Only the latest few of a person count. */
export async function registerDevice({ token, app, platform, language }, { user, session }) {
  await PushDevice.updateOne(
    { fcmToken: token },
    { userId: user._id, sessionId: session._id, app, platform, language, enabled: true },
    { upsert: true },
  );
  const old = await PushDevice.find({ userId: user._id })
    .sort({ lastUpdated: -1 })
    .skip(MOST_EACH)
    .select('_id');
  if (old.length) await PushDevice.deleteMany({ _id: { $in: old } });
}
