import mongoose from 'mongoose';
import { person, text } from '../../db/fields.js';

export const REPORT_REASONS = Object.freeze(['spam', 'scam', 'offensive', 'wrong', 'other']);

/** Someone asking an admin to look at something people published. */
const reportSchema = new mongoose.Schema(
  {
    reporterId: person,
    kind: {
      type: String,
      enum: ['post', 'listing', 'place', 'event', 'promotion', 'job', 'stall', 'comment', 'user'],
      required: true,
    },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    note: text(500),
    /** open: new. closed: settled before the reasons were kept apart. */
    status: { type: String, enum: ['open', 'reviewing', 'resolved', 'rejected', 'closed'], default: 'open' },
  },
  { timestamps: true },
);
reportSchema.index({ reporterId: 1, targetId: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: 1 });
reportSchema.index({ targetId: 1 });

export const Report = mongoose.model('Report', reportSchema);

/** Not settled yet: new, or someone is looking at it. */
export const UNSETTLED = Object.freeze(['open', 'reviewing']);

/** `status` says how they ended: "resolved" when something was done, "rejected" when nothing was wrong. */
export const closeReports = (targetId, status = 'resolved') =>
  Report.updateMany({ targetId, status: { $in: UNSETTLED } }, { status });
