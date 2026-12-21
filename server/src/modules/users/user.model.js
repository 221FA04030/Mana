import mongoose from 'mongoose';

export const ROLES = Object.freeze({ USER: 'user', OWNER: 'owner', ADMIN: 'admin' });

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 60 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    emailVerified: { type: Boolean, default: false },
    passwordHash: { type: String, select: false },
    googleId: { type: String, select: false },
    role: { type: String, enum: Object.values(ROLES), default: ROLES.USER },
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

export const User = mongoose.model('User', userSchema);
