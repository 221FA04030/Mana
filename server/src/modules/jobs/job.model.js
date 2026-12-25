import mongoose from 'mongoose';
import {
  isSample,
  person,
  photoIds,
  required,
  reviewRecord,
  reviewStatus,
  rupees,
  text,
} from '../../db/fields.js';

export const JOB_CATEGORIES = Object.freeze([
  'software_it',
  'sales_marketing',
  'retail_shops',
  'hospitality_hotels',
  'restaurants',
  'delivery_logistics',
  'office_administration',
  'teaching_education',
  'healthcare',
  'manufacturing',
  'part_time',
  'other',
]);
export const EMPLOYMENT_TYPES = Object.freeze([
  'full_time',
  'part_time',
  'contract',
  'temporary',
  'internship',
]);
/** Years of work asked for. */
export const EXPERIENCE = Object.freeze(['none', 'under_2', '2_to_5', 'over_5']);
/** What a month of each comes to, to compare pay: 26 working days of 8 hours. */
export const MONTHS_PAY = Object.freeze({ hour: 208, day: 26, month: 1, year: 1 / 12 });
/** Inside Mana Tenali, or on the employer's own page. */
export const APPLY_BY = Object.freeze(['mana', 'link']);
/** Why the owner stopped taking applications. An open job has neither. */
export const CLOSED_AS = Object.freeze(['closed', 'filled']);

const jobSchema = new mongoose.Schema(
  {
    ownerId: person,
    title: required(100),
    company: required(100),
    category: { type: String, enum: JOB_CATEGORIES, required: true },
    description: required(3000),
    responsibilities: text(2000), // one to a line, like the qualifications
    qualifications: text(2000),
    experience: { type: String, enum: EXPERIENCE, required: true },
    employmentType: { type: String, enum: EMPLOYMENT_TYPES, required: true },
    salaryFrom: rupees,
    salaryTo: rupees,
    salaryPer: { type: String, enum: Object.keys(MONTHS_PAY) },
    /** The most it pays in a month, for the salary filter only. */
    salaryMonthly: { type: Number, min: 0 },
    workingHours: text(120),
    locality: required(60),
    address: text(160),
    phone: { type: String, match: /^\+\d{8,15}$/ },
    email: text(254),
    applyBy: { type: String, enum: APPLY_BY, required: true },
    applyUrl: { type: String, match: /^https:\/\//, maxlength: 500 },
    deadline: Date, // the last moment of its last day
    photoIds, // the company's logo
    closedAs: { type: String, enum: CLOSED_AS },
    status: reviewStatus,
    ...reviewRecord,
    reviewNote: text(300), // why an admin sent it back or hid it; for the owner
    isSample,
  },
  { timestamps: true },
);
jobSchema.index({ status: 1, createdAt: -1, _id: -1 });
jobSchema.index({ status: 1, category: 1, createdAt: -1, _id: -1 });
jobSchema.index({ status: 1, locality: 1, createdAt: -1, _id: -1 });
jobSchema.index({ status: 1, updatedAt: 1 }); // the review queue
jobSchema.index({ ownerId: 1, createdAt: -1 });

export const Job = mongoose.model('Job', jobSchema);

/** Still taking applications. */
export const openJobs = (now) => ({
  closedAs: null,
  $or: [{ deadline: null }, { deadline: { $gt: now } }],
});
export const isOpenJob = (job, now = new Date()) => !job.closedAs && !(job.deadline <= now);
