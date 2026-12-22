import mongoose from 'mongoose';
import { text } from '../../db/fields.js';
import { MODULE_NAMES } from '../access/permissions.js';

const on = { type: Boolean, default: true };
const off = { type: Boolean, default: false };

/** One document: how the platform behaves. Keys and passwords stay in the server's environment, never here. */
const settingSchema = new mongoose.Schema(
  {
    _id: { type: String, default: 'platform' },
    features: Object.fromEntries(MODULE_NAMES.map((name) => [name, on])),
    uploads: on,
    announcements: on,
    /** New and edited Buy & Sell and rental listings wait for approval, as places and events always do. */
    reviewListings: off,
    // Protected: only a Super Admin changes these.
    registration: on,
    maintenance: off,
    maintenanceMessage: text(200),
    /** How long after signing in, or confirming the password, sensitive actions are allowed. */
    confirmMinutes: { type: Number, min: 5, max: 120, default: 30 },
  },
  { timestamps: true },
);

export const Setting = mongoose.model('Setting', settingSchema);
export const PROTECTED_SETTINGS = Object.freeze([
  'registration',
  'maintenance',
  'maintenanceMessage',
  'confirmMinutes',
]);
