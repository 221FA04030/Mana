import mongoose from 'mongoose';
import { required, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;

/** What staff write to each other about something under review or reported. Never shown to members. */
const noteSchema = new mongoose.Schema({
  targetId: { type: ObjectId, required: true },
  authorId: { type: ObjectId, required: true },
  authorName: text(60),
  text: required(1000),
  at: { type: Date, default: Date.now },
});
noteSchema.index({ targetId: 1, at: -1 });

export const ModerationNote = mongoose.model('ModerationNote', noteSchema);
