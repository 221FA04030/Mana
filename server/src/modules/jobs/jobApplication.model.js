import mongoose from 'mongoose';
import { person, required, text } from '../../db/fields.js';

const { ObjectId } = mongoose.Schema.Types;

/** Someone applying for a job. Only the person who posted the job and the applicant ever see it. */
const jobApplicationSchema = new mongoose.Schema(
  {
    jobId: { type: ObjectId, ref: 'Job', required: true },
    applicantId: person,
    name: required(60),
    email: required(254),
    phone: { type: String, match: /^\+\d{8,15}$/, required: true },
    message: text(1000),
    resumeUrl: { type: String, match: /^https:\/\//, maxlength: 500 },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);
jobApplicationSchema.index({ jobId: 1, applicantId: 1 }, { unique: true }); // one each
jobApplicationSchema.index({ jobId: 1, createdAt: -1, _id: -1 });
jobApplicationSchema.index({ applicantId: 1 });

export const JobApplication = mongoose.model('JobApplication', jobApplicationSchema);
