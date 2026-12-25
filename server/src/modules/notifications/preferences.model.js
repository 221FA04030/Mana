import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

const on = { type: Boolean, default: true };

/** What a person wants to hear about. Someone who never chose has no document, which means the defaults. */
const preferencesSchema = new mongoose.Schema(
  {
    userId: { ...person, unique: true },
    events: on,
    offers: on,
    promotions: on,
    /** Messages outside the app, on the devices in PushDevice. Off until the person asks for them. */
    pushEnabled: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const NotificationPreferences = mongoose.model('NotificationPreferences', preferencesSchema);

export const PREFERENCES = Object.freeze(['events', 'offers', 'promotions', 'pushEnabled']);
/** Announcements have no switch: they are for everyone they are sent to. */
export const PREFERENCE_OF = Object.freeze({ event: 'events', offer: 'offers', promotion: 'promotions' });

const DEFAULTS = Object.freeze({ events: true, offers: true, promotions: true, pushEnabled: false });
export const toPreferences = (doc) =>
  Object.fromEntries(PREFERENCES.map((name) => [name, doc?.[name] ?? DEFAULTS[name]]));
