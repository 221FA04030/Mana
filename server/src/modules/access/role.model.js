import mongoose from 'mongoose';
import { required, text } from '../../db/fields.js';
import { ALL_PERMISSIONS } from './permissions.js';

/** A custom role, or the changed permissions of a built-in one (same `key`). See DEFAULT_ROLES. */
const roleSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, immutable: true, match: /^[a-z][a-z0-9_]{1,59}$/ },
    name: required(40),
    description: text(200),
    permissions: { type: [{ type: String, enum: ALL_PERMISSIONS }], default: [] },
  },
  { timestamps: true },
);

export const Role = mongoose.model('Role', roleSchema);
