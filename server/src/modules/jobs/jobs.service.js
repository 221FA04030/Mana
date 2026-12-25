import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { isOwner } from '../../utils/owner.js';
import { WORD_FIELDS, wordFilter } from '../../utils/search.js';
import { canContent } from '../access/access.js';
import { recordAudit } from '../audit/audit.js';
import { refuseCopy } from '../review/copies.js';
import { reviewedContent } from '../review/review.service.js';
import { applicationOf, countApplications } from './applications.service.js';
import { Job, openJobs } from './job.model.js';
import { NOT_ON_JOB_CARDS, toJob, toJobCard } from './job.view.js';

const SORTS = {
  newest: { createdAt: -1, _id: -1 },
  salary: { salaryMonthly: -1, _id: -1 },
};

/** What an edit clears when the form leaves it empty. */
export const JOB_OPTIONAL =
  'responsibilities qualifications salaryFrom salaryTo salaryPer salaryMonthly workingHours address phone email applyUrl deadline'.split(
    ' ',
  );

const content = reviewedContent({
  Model: Job,
  noun: 'job',
  toCard: toJobCard,
  toView: async (doc, config, { isMine, viewer }) => ({
    ...toJob(doc, config),
    /** When this person applied, if they did. */
    appliedAt: isMine ? null : ((await applicationOf(doc._id, viewer))?.createdAt ?? null),
    ...(isMine && { applicationCount: (await countApplications([doc._id])).get(String(doc._id)) ?? 0 }),
  }),
  optional: JOB_OPTIONAL,
});

export const jobs = {
  ...content,

  /** Only jobs that still take applications. */
  list({ page, q, category, locality, employmentType, experience, minSalary, sort }, config) {
    const filter = {
      status: REVIEW.APPROVED,
      ...openJobs(new Date()),
      ...wordFilter(q, WORD_FIELDS.job),
      ...(category && { category }),
      ...(locality && { locality }),
      ...(employmentType && { employmentType }),
      ...(experience && { experience }),
      ...(minSalary && { salaryMonthly: { $gte: minSalary } }),
    };
    return content.cards(Job.find(filter).select(NOT_ON_JOB_CARDS).sort(SORTS[sort]), page, config);
  },

  /** With how many applied to each. */
  async listMine(user, query, config) {
    const { data, meta } = await content.listMine(user, query, config);
    const counts = await countApplications(data.map(({ id }) => id));
    return { data: data.map((job) => ({ ...job, applicationCount: counts.get(job.id) ?? 0 })), meta };
  },

  async create(input, owner, config) {
    const { title, company, locality } = input;
    await refuseCopy(
      Job,
      { ownerId: owner._id, title, company, locality, ...openJobs(new Date()) },
      'You have already posted this job. You can edit it in My Activity.',
    );
    return content.create(input, owner, config);
  },

  /**
   * Closes a job, marks it as filled or opens it again. It changes nothing people read about the job, so it
   * needs no new approval and does not count as an edit.
   */
  async setState(id, state, user, config) {
    const doc = await Job.findById(id);
    if (!doc) throw AppError.notFound('This job is no longer here.');
    const isMine = isOwner(user, doc.ownerId);
    if (!isMine && !canContent(user, 'update', 'job', doc)) throw AppError.forbidden();
    if (state === 'open' && doc.deadline <= new Date())
      throw AppError.invalid('The last day to apply has passed. Edit the job and choose a later day.');
    doc.closedAs = state === 'open' ? undefined : state;
    await doc.save({ timestamps: false });
    if (!isMine) {
      const target = { targetKind: 'job', targetId: doc._id, targetName: doc.title };
      const action = state === 'open' ? 'content.reopen' : 'content.close';
      await recordAudit(user, { action, ...target, targetUserId: doc.ownerId });
    }
    return content.get(id, user, config);
  },
};
