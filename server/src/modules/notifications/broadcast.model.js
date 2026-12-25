import mongoose from 'mongoose';
import { NEWS_TYPES, REASONS } from './notification.model.js';

const { ObjectId, Mixed } = mongoose.Schema.Types;
const count = { type: Number, default: 0 };

/**
 * One piece of news on its way to many people. Kept in the database, so a restart goes on where it stopped, and
 * `key` makes sure that the same news is never sent twice. See broadcaster.js.
 */
const broadcastSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    type: { type: String, enum: NEWS_TYPES, required: true },
    reason: { type: String, enum: REASONS, default: 'new' },
    kind: { type: String, required: true },
    targetId: { type: ObjectId, required: true },
    /** What people were told about an event, to notice later that it changed. */
    facts: Mixed,
    status: { type: String, enum: ['queued', 'running', 'done', 'failed', 'cancelled'], default: 'queued' },
    runAt: { type: Date, required: true },
    leaseUntil: Date, // while it is running: whoever runs it is taken to have stopped after this
    attempts: count,
    error: { type: String, maxlength: 300 },
    startedAt: Date,
    finishedAt: Date,
    lastUserId: ObjectId, // everyone up to here has been told
    recipients: count,
    push: {
      devices: count, // how many it was sent for
      accepted: count, // Firebase took it; that does not say it arrived
      failed: count,
      unknown: count, // no clear answer from Firebase
    },
  },
  { timestamps: true },
);
broadcastSchema.index({ status: 1, runAt: 1 });
broadcastSchema.index({ targetId: 1, createdAt: -1 });

export const Broadcast = mongoose.model('Broadcast', broadcastSchema);
