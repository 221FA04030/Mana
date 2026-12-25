import mongoose from 'mongoose';
import { required, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;

/**
 * A beautiful place in Tenali, photographed for Home by the administrators, who call these "Places". Not a Place:
 * those are the restaurants, hotels, services and businesses people add.
 */
const sightSchema = new mongoose.Schema(
  {
    name: required(80),
    photoId: { type: String, required: true, maxlength: 200 }, // in Cloudinary, as every photo here
    isActive: { type: Boolean, default: true },
    createdBy: { type: ObjectId, required: true },
    createdByName: text(60),
  },
  { timestamps: true },
);
sightSchema.index({ isActive: 1, createdAt: -1 });

export const Sight = mongoose.model('Sight', sightSchema);
