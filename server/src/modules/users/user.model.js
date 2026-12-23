import mongoose from 'mongoose';

export const ROLES = Object.freeze({ USER: 'user', OWNER: 'owner', ADMIN: 'admin' });

export const GENDERS = Object.freeze(['male', 'female']);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    /** Kept from when people signed in with it; no longer asked for or used. Never shown to anyone. */
    phone: { type: String, match: /^\+91[6-9]\d{9}$/ },
    gender: { type: String, enum: GENDERS },
    emailVerified: { type: Boolean, default: false },
    passwordHash: { type: String, select: false },
    googleId: { type: String, select: false },
    /** One of ROLES, a built-in admin role or a custom one: see access/permissions.js and Role. */
    role: { type: String, match: /^[a-z][a-z0-9_]{1,59}$/, default: ROLES.USER },
    status: { type: String, enum: ['active', 'suspended'], default: 'active' },
    suspension: { type: { reason: String, at: Date, byName: String }, _id: false, default: undefined },
    /** Checked by staff. Apart from emailVerified, which decides how accounts are linked at sign-in. */
    isVerified: { type: Boolean, default: false },
    lastLoginAt: Date,
    lastActiveAt: Date,
    locality: { type: String, trim: true, maxlength: 60 },
    avatarId: String, // Cloudinary public id
    isSample: { type: Boolean, default: undefined },
  },
  { timestamps: true },
);
userSchema.index(
  { googleId: 1 },
  { unique: true, partialFilterExpression: { googleId: { $type: 'string' } } },
);

userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } });
userSchema.index({ createdAt: -1 });
userSchema.index({ role: 1, createdAt: -1 });
userSchema.index({ status: 1, createdAt: -1 });
userSchema.index({ lastActiveAt: -1 });

export const User = mongoose.model('User', userSchema);
