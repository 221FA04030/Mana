import mongoose from 'mongoose';
import { required, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;

/** A message from Mana Tenali. Sending it puts one notification in each chosen person's list. */
const announcementSchema = new mongoose.Schema(
  {
    title: required(80),
    body: required(300),
    audience: {
      kind: { type: String, enum: ['everyone', 'role', 'locality', 'people'], required: true },
      role: text(60),
      locality: text(60),
      userIds: { type: [ObjectId], default: undefined },
    },
    status: { type: String, enum: ['draft', 'sending', 'sent', 'withdrawn'], default: 'draft' },
    createdBy: { type: ObjectId, required: true },
    createdByName: text(60),
    sentAt: Date,
    recipients: { type: Number, default: 0 },
  },
  { timestamps: true },
);
announcementSchema.index({ createdAt: -1 });
announcementSchema.index({ sentAt: -1 });

export const Announcement = mongoose.model('Announcement', announcementSchema);
