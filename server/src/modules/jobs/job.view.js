import { largePhotos, photoUrl } from '../uploads/cloudinary.js';
import { isOpenJob } from './job.model.js';

/** What no card shows, so lists need not read it. */
export const NOT_ON_JOB_CARDS = '-description -responsibilities -qualifications -reviewNote';

/** Details nobody gave are null, never guessed. */
export const toJobCard = (d, config) => ({
  id: String(d._id),
  title: d.title,
  company: d.company,
  category: d.category,
  locality: d.locality,
  salaryFrom: d.salaryFrom ?? null,
  salaryTo: d.salaryTo ?? null,
  salaryPer: d.salaryPer ?? null,
  employmentType: d.employmentType,
  experience: d.experience,
  deadline: d.deadline ?? null,
  isOpen: isOpenJob(d),
  closedAs: d.closedAs ?? null,
  postedAt: d.createdAt,
  status: d.status,
  imageUrl: photoUrl(config, d.photoIds[0], { width: 240, height: 240 }),
});

export const toJob = (d, config) => ({
  ...toJobCard(d, config),
  description: d.description,
  responsibilities: d.responsibilities ?? null,
  qualifications: d.qualifications ?? null,
  workingHours: d.workingHours ?? null,
  address: d.address ?? null,
  phone: d.phone ?? null,
  email: d.email ?? null,
  applyBy: d.applyBy,
  applyUrl: d.applyUrl ?? null,
  photos: largePhotos(config, d.photoIds),
});

export const toApplication = (d) => ({
  id: String(d._id),
  name: d.name,
  email: d.email,
  phone: d.phone,
  message: d.message ?? null,
  resumeUrl: d.resumeUrl ?? null,
  at: d.createdAt,
});
