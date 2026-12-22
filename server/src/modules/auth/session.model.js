import mongoose from 'mongoose';

/** One signed-in device. Only a hash of the cookie's token is kept, so a leaked database signs nobody in. */
const sessionSchema = new mongoose.Schema(
  {
    tokenHash: { type: String, required: true, unique: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    expiresAt: { type: Date, required: true },
    device: { type: String, maxlength: 200 }, // the browser's own description, for the person's list
    /** When the password was last given again. Sensitive admin actions ask for this. */
    confirmedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
sessionSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 }); // MongoDB removes expired sessions

export const Session = mongoose.model('Session', sessionSchema);
