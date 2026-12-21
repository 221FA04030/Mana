import mongoose from 'mongoose';
import { person, text } from '../../db/fields.js';

export const REPORT_REASONS = Object.freeze(['spam', 'scam', 'offensive', 'wrong', 'other']);

/** Someone asking an admin to look at something people published. */
const reportSchema = new mongoose.Schema(
  {
    reporterId: person,
    kind: { type: String, enum: ['post', 'listing', 'place', 'event', 'promotion'], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    note: text(500),
    status: { type: String, enum: ['open', 'closed'], default: 'open' },
  },
  { timestamps: true },
);
reportSchema.index({ reporterId: 1, targetId: 1 }, { unique: true });
reportSchema.index({ status: 1, createdAt: 1 });
reportSchema.index({ targetId: 1 });

export const Report = mongoose.model('Report', reportSchema);

export const closeReports = (targetId) =>
  Report.updateMany({ targetId, status: 'open' }, { status: 'closed' });
