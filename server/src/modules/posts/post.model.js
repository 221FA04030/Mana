import mongoose from 'mongoose';
import { isSample, person, photoIds, required, text } from '../../db/fields.js';

/** What a post is about. Optional: older posts, and people who skip it, have none. */
export const POST_TOPICS = Object.freeze([
  'question',
  'update',
  'recommend',
  'help',
  'lost_found',
  'culture',
]);

const postSchema = new mongoose.Schema(
  {
    authorId: person,
    text: required(1000),
    photoIds,
    locality: text(60),
    topic: { type: String, enum: POST_TOPICS },
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['published', 'hidden'], default: 'published' },
    editedAt: Date, // when its author last changed it
    isSample,
  },
  { timestamps: true },
);
// Lists sort by createdAt, then _id. With both in the index MongoDB reads one page, not every match.
postSchema.index({ status: 1, locality: 1, createdAt: -1, _id: -1 });
postSchema.index({ status: 1, createdAt: -1, _id: -1 });
postSchema.index({ status: 1, likeCount: -1, commentCount: -1, _id: -1 }); // popular
postSchema.index({ authorId: 1, createdAt: -1 });

postSchema.index({ createdAt: -1 });

export const Post = mongoose.model('Post', postSchema);
