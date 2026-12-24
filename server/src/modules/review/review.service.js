import { REVIEW } from '../../db/fields.js';
import { AppError } from '../../utils/AppError.js';
import { can, canContent } from '../access/access.js';
import { contentPermission, MODULE_NAMES, MODULES } from '../access/permissions.js';
import { recordAudit } from '../audit/audit.js';
import { assertMayRemove, isOwner } from '../../utils/owner.js';
import { getPage } from '../../utils/pages.js';
import { forgetContent } from '../content/forget.js';
import { isSavedBy } from '../favourites/favourite.model.js';
import { KINDS } from '../content/kinds.js';
import { dropPhotos } from '../content/photos.js';
import { decide } from '../moderation/decide.js';
import { assertMayUsePhotos } from '../uploads/ownPhotos.js';

const NEWEST = { createdAt: -1, _id: -1 };
const LONGEST_WAITING = { updatedAt: 1, _id: 1 };

/**
 * Content an admin approves before anyone else sees it: places, events and promotions.
 * `noun` is also its name in content/kinds.js, and its photo folder.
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
    const access = { isMine: isOwner(viewer, doc?.ownerId), isAdmin: canContent(viewer, 'view', noun, doc) };
    if (!doc || (doc.status !== REVIEW.APPROVED && !access.isMine && !access.isAdmin)) throw gone();
    const review = {
      status: doc.status,
      note: doc.reviewNote ?? null,
      version: doc.updatedAt,
      /** An edit sends it in again, so while it waits the last change is when. */
      submittedAt: doc.status === REVIEW.PENDING ? doc.updatedAt : doc.createdAt,
      reviewedAt: doc.reviewedAt ?? null,
      canReview: canContent(viewer, 'approve', noun, doc),
    };
    return {
      ...(await toView(doc, config, { ...access, viewer })),
      isMine: access.isMine,
      isSaved: await isSavedBy(viewer, id),
      review: access.isMine || access.isAdmin ? review : null,
    };
  }

  return {
    cards,
    get,

    /** With when each was added, which public cards do not say. */
    async listMine(user, { page }, config) {
      const { docs, meta } = await getPage(Model.find({ ownerId: user._id }).sort(NEWEST), page);
      return { data: docs.map((doc) => ({ ...toCard(doc, config), createdAt: doc.createdAt })), meta };
    },

    /** Only what this person may decide about. */
    listWaiting(admin, { page }, config) {
      const mine = MODULE_NAMES.filter(
        (name) => MODULES[name].kind === noun && can(admin, contentPermission(name, 'approve')),
      );
      if (!mine.length) throw AppError.forbidden();
      const types = mine.map((name) => MODULES[name].type).filter(Boolean);
      const filter = { status: REVIEW.PENDING, ...(types.length && { type: { $in: types } }) };
      return cards(Model.find(filter).sort(LONGEST_WAITING), page, config);
    },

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
      assertMayUsePhotos(input.photoIds, { kept: doc.photoIds, purpose: noun, user });
      const fields = await prepare(input, user);
      const dropped = doc.photoIds.filter((photo) => !fields.photoIds.includes(photo));
      const cleared = Object.fromEntries(optional.map((name) => [name, undefined]));
      doc.set({ ...cleared, ...fields, status: REVIEW.PENDING, reviewNote: undefined });
      await doc.save();
      await dropPhotos(config, dropped);
      return get(id, user, config);
    },

    async review(id, decision, admin, config) {
      await decide(noun, id, decision, admin);
      return get(id, admin, config);
    },

    async remove(id, user, config) {
      const doc = await Model.findById(id).lean();
      if (!doc) throw gone();
      assertMayRemove(user, doc.ownerId, noun, doc);
      await Model.deleteOne({ _id: id });
      await forgetContent(id);
      await dropPhotos(config, doc.photoIds);
      if (!isOwner(user, doc.ownerId)) {
        const target = { targetKind: noun, targetId: doc._id, targetName: KINDS[noun].name(doc) };
        await recordAudit(user, { action: 'content.delete', ...target, targetUserId: doc.ownerId });
      }
    },
  };
}
