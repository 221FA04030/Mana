import mongoose from 'mongoose';
import { person } from '../../db/fields.js';

const likeSchema = new mongoose.Schema({
  postId: { type: mongoose.Schema.Types.ObjectId, ref: 'Post', required: true },
  userId: person,
});
likeSchema.index({ postId: 1, userId: 1 }, { unique: true }); // one like per person

export const PostLike = mongoose.model('PostLike', likeSchema);
