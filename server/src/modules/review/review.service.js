import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { assertMayRemove, isAdmin, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { forgetContent } from '../content/forget.js';
import { isSavedBy } from '../favourites/favourite.model.js';
import { notifyDecision } from '../notifications/notify.js';
import { closeReports } from '../reports/report.model.js';
import { deletePhotos } from '../uploads/cloudinary.js';

const NEWEST = { createdAt: -1, _id: -1 };
const LONGEST_WAITING = { updatedAt: 1, _id: 1 };

/**
 * Content an admin approves before anyone else sees it: places, events and promotions.
 * `noun` is also its name in content/kinds.js.
 * `toCard(doc, config)` and `toView(doc, config, access)` shape the answers; `optional` names what an
 * edit clears when the form leaves it empty; `prepare(input, user)` may check or complete the input.
 */
export function reviewedContent({ Model, noun, toCard, toView, optional, prepare = (input) => input }) {
  const gone = () => AppError.notFound(`This ${noun} is no longer here.`);

  async function cards(query, page, config) {
    const { docs, meta } = await getPage(query, page);
    return { data: docs.map((doc) => toCard(doc, config)), meta };
  }

  async function get(id, viewer, config) {
    const doc = await Model.findById(id).lean();
    const access = { isMine: isOwner(viewer, doc?.ownerId), isAdmin: isAdmin(viewer) };
    if (!doc || (doc.status !== REVIEW.APPROVED && !access.isMine && !access.isAdmin)) throw gone();
    const review = { status: doc.status, note: doc.reviewNote ?? null, version: doc.updatedAt };
    return {
      ...(await toView(doc, config, access)),
      isMine: access.isMine,
      isSaved: await isSavedBy(viewer, id),
      review: access.isMine || access.isAdmin ? review : null,
    };
  }

  return {
    cards,
    get,

    listMine: (user, { page }, config) => cards(Model.find({ ownerId: user._id }).sort(NEWEST), page, config),

    listWaiting: ({ page }, config) =>
      cards(Model.find({ status: REVIEW.PENDING }).sort(LONGEST_WAITING), page, config),

    async create(input, owner, config) {
      const doc = await Model.create({ ...(await prepare(input, owner)), ownerId: owner._id });
      return get(doc._id, owner, config);
    },

    /** Every edit goes back to review: an approved page must not turn into something nobody checked. */
    async update(id, input, user, config) {
      const doc = await Model.findById(id);
      if (!doc) throw gone();
      if (!isOwner(user, doc.ownerId)) throw AppError.forbidden();
      if (input.type !== doc.type) throw AppError.invalid(`A ${noun} cannot change its type.`);
      const fields = await prepare(input, user);
      const dropped = doc.photoIds.filter((photo) => !fields.photoIds.includes(photo));
      const cleared = Object.fromEntries(optional.map((name) => [name, undefined]));
      doc.set({ ...cleared, ...fields, status: REVIEW.PENDING, reviewNote: undefined });
      await doc.save();
      await deletePhotos(config, dropped);
      return get(id, user, config);
    },

    async review(id, { decision, note, version }, admin, config) {
      const change = note
        ? { $set: { status: decision, reviewNote: note } }
        : { $set: { status: decision }, $unset: { reviewNote: 1 } };
      const doc = await Model.findOneAndUpdate({ _id: id, updatedAt: new Date(version) }, change).lean();
      if (!doc) {
        if (!(await Model.exists({ _id: id }))) throw gone();
        throw AppError.conflict(`This ${noun} changed while you were reading it. Reload and check it again.`);
      }
      if (decision === REVIEW.HIDDEN) await closeReports(id);
      const news = { kind: noun, targetId: id, ownerId: doc.ownerId, actorId: admin._id };
      await notifyDecision({ ...news, outcome: decision, note });
      return get(id, admin, config);
    },

    async remove(id, user, config) {
      const doc = await Model.findById(id).lean();
      if (!doc) throw gone();
      assertMayRemove(user, doc.ownerId);
      await Model.deleteOne({ _id: id });
      await forgetContent(id);
      await deletePhotos(config, doc.photoIds);
    },
  };
}
