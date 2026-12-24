import mongoose from 'mongoose';
import { person, required } from '../../db/fields.js';

const commentSchema = new mongoose.Schema(
  {
    postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
    authorId: person,
    text: required(500),
    editedAt: Date, // when its writer last changed it
  },
  { timestamps: true },
);
commentSchema.index({ postId: 1, createdAt: -1, _id: -1 });

commentSchema.index({ createdAt: -1 });
commentSchema.index({ authorId: 1, createdAt: -1 });

export const Comment = mongoose.model('Comment', commentSchema);
