import { AppError } from '../../utils/AppError.js';
import { getTablePage } from '../admin/adminPages.js';
import { recordAudit } from '../audit/audit.js';
import { deletePhotos, photoUrl } from '../uploads/cloudinary.js';
import { assertMayUsePhotos } from '../uploads/ownPhotos.js';
import { Sight } from './sight.model.js';

/** Also the folder their photos are in. */
export const SIGHT = 'sight';
const NEWEST = { createdAt: -1, _id: -1 };
const CARD = { width: 1200, height: 632 };

const gone = () => AppError.notFound('This place is no longer here.');
const audit = (admin, step, doc) =>
  recordAudit(admin, {
    action: `sight.${step}`,
    targetKind: SIGHT,
    targetId: doc._id,
    targetName: doc.name,
  });

const toView = (doc, config) => ({
  id: String(doc._id),
  name: doc.name,
  photoId: doc.photoId,
  imageUrl: photoUrl(config, doc.photoId, CARD),
  isActive: doc.isActive,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

/** The newest published ones, as slides for the top of Home. */
export async function sightSlides(config, most) {
  const docs = await Sight.find({ isActive: true }).sort(NEWEST).limit(most).lean();
  return docs.map((doc) => ({
    id: String(doc._id),
    type: SIGHT,
    title: doc.name,
    imageUrl: photoUrl(config, doc.photoId, CARD),
  }));
}

export async function listSights({ page }, config) {
  const { docs, meta } = await getTablePage(Sight, {}, { page, sort: NEWEST });
  return { data: docs.map((doc) => toView(doc, config)), meta };
}

/** Removes a photo that has just been dropped, unless another place shows it too. */
async function dropPhoto(photoId, config) {
  if (!(await Sight.exists({ photoId }))) await deletePhotos(config, [photoId]);
}

export async function createSight({ name, photoId, isActive }, admin, config) {
  assertMayUsePhotos([photoId], { kept: [], purpose: SIGHT, user: admin });
  const doc = await Sight.create({
    name,
    photoId,
    isActive,
    createdBy: admin._id,
    createdByName: admin.name,
  });
  await audit(admin, 'create', doc);
  return toView(doc, config);
}

/** Changes what is given: the name, the photo, or whether Home may show it. */
export async function updateSight(id, changes, admin, config) {
  const before = await Sight.findById(id).lean();
  if (!before) throw gone();
  if (changes.photoId)
    assertMayUsePhotos([changes.photoId], { kept: [before.photoId], purpose: SIGHT, user: admin });
  const doc = await Sight.findByIdAndUpdate(id, changes, {
    returnDocument: 'after',
    runValidators: true,
  }).lean();
  if (!doc) throw gone();
  if (doc.photoId !== before.photoId) await dropPhoto(before.photoId, config);
  const isSwitch = changes.name === undefined && changes.photoId === undefined;
  await audit(admin, isSwitch ? (changes.isActive ? 'publish' : 'unpublish') : 'update', doc);
  return toView(doc, config);
}

export async function deleteSight(id, admin, config) {
  const doc = await Sight.findByIdAndDelete(id).lean();
  if (!doc) throw gone();
  await dropPhoto(doc.photoId, config);
  await audit(admin, 'delete', doc);
}
