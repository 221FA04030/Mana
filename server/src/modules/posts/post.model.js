import mongoose from 'mongoose';
import { isSample, person, photoIds, required, text } from '../../db/fields.js';

const postSchema = new mongoose.Schema(
  {
    authorId: person,
    text: required(1000),
    photoIds,
    locality: text(60),
    likeCount: { type: Number, default: 0, min: 0 },
    commentCount: { type: Number, default: 0, min: 0 },
    status: { type: String, enum: ['published', 'hidden'], default: 'published' },
    isSample,
  },
  { timestamps: true },
);
postSchema.index({ status: 1, locality: 1, createdAt: -1 });
postSchema.index({ status: 1, createdAt: -1 });
postSchema.index({ authorId: 1, createdAt: -1 });

postSchema.index({ createdAt: -1 });

export const Post = mongoose.model('Post', postSchema);
