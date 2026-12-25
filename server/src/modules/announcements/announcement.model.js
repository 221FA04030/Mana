import mongoose from 'mongoose';
import { required, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;

export const ANNOUNCEMENT_TYPES = Object.freeze(['general', 'update', 'service', 'community']);
export const PRIORITIES = Object.freeze(['normal', 'important', 'urgent']);

/** A message from Mana Tenali. Sending it puts one notification in each chosen person's list. */
const announcementSchema = new mongoose.Schema(
  {
    title: required(80),
    body: required(2000),
    type: { type: String, enum: ANNOUNCEMENT_TYPES, default: 'general' },
    priority: { type: String, enum: PRIORITIES, default: 'normal' },
    photoIds: { type: [String], default: [], validate: (list) => list.length <= 1 },
    /** A button under the message: both or neither. A page of this site ("/events") or an https address. */
    actionText: text(30),
    actionUrl: { type: String, match: /^(https:\/\/|\/(?![/\\]))/, maxlength: 500 },
    audience: {
      kind: { type: String, enum: ['everyone', 'role', 'locality', 'people'], required: true },
      role: text(60),
      locality: text(60),
      userIds: { type: [ObjectId], default: undefined },
    },
    /** While it is "sending", the broadcaster is working through its people; "failed" can be tried again. */
    status: {
      type: String,
      enum: ['draft', 'sending', 'sent', 'failed', 'withdrawn'],
      default: 'draft',
    },
    isArchived: { type: Boolean, default: false },
    createdBy: { type: ObjectId, required: true },
    createdByName: text(60),
    sentBy: ObjectId,
    sentByName: text(60),
    sentAt: Date,
    recipients: { type: Number, default: 0 },
  },
  { timestamps: true },
);
announcementSchema.index({ createdAt: -1 });
announcementSchema.index({ sentAt: -1 });

export const Announcement = mongoose.model('Announcement', announcementSchema);
