import mongoose from 'mongoose';
import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { notifyActivity } from '../notifications/notify.js';
import { isOpenJob, Job } from './job.model.js';
import { toApplication } from './job.view.js';
import { JobApplication } from './jobApplication.model.js';

const DUPLICATE = 11000;

export const applicationOf = (jobId, user) => JobApplication.findOne({ jobId, applicantId: user._id }).lean();

/** How many applied to each of these jobs: a Map by job id. */
export async function countApplications(jobIds) {
  if (!jobIds.length) return new Map();
  const rows = await JobApplication.aggregate([
    { $match: { jobId: { $in: jobIds.map((id) => new mongoose.Types.ObjectId(String(id))) } } },
    { $group: { _id: '$jobId', count: { $sum: 1 } } },
  ]);
  return new Map(rows.map(({ _id, count }) => [String(_id), count]));
}

/** Names, phone numbers and emails of applicants: for the person who posted the job, and nobody else. */
export async function listApplications(jobId, user, page) {
  const job = await Job.findById(jobId).select('ownerId').lean();
  if (!job) throw AppError.notFound('This job is no longer here.');
  if (!isOwner(user, job.ownerId)) throw AppError.forbidden();
  const { docs, meta } = await getPage(JobApplication.find({ jobId }).sort({ createdAt: -1, _id: -1 }), page);
  return { data: docs.map(toApplication), meta };
}

export async function apply(jobId, input, user) {
  const job = await Job.findOne({ _id: jobId, status: REVIEW.APPROVED }).lean();
  if (!job) throw AppError.notFound('This job is no longer here.');
  if (isOwner(user, job.ownerId)) throw AppError.invalid('This is your own job.');
  if (!isOpenJob(job)) throw AppError.conflict('This job no longer takes applications.');
  if (job.applyBy !== 'mana') throw AppError.invalid("Apply for this job on the employer's own page.");
  try {
    const application = await JobApplication.create({ ...input, jobId, applicantId: user._id });
    await notifyActivity({
      type: 'application',
      kind: 'job',
      targetId: job._id,
      ownerId: job.ownerId,
      actorId: user._id,
    });
    return { appliedAt: application.createdAt };
  } catch (err) {
    if (err.code === DUPLICATE) throw AppError.conflict('You have already applied for this job.');
    throw err;
  }
}

/** Takes an application back, with everything it said. */
export const withdraw = (jobId, user) => JobApplication.deleteOne({ jobId, applicantId: user._id });
