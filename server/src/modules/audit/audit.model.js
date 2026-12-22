import mongoose from 'mongoose';
import { text } from '../../db/fields.js';

const { ObjectId, Mixed } = mongoose.Schema.Types;

/** What an administrator did. Written once: the application cannot change or delete an entry. */
const auditSchema = new mongoose.Schema({
  actorId: { type: ObjectId, required: true },
  actorName: text(60), // as it was then: accounts can be renamed or deleted
  actorRole: text(60),
  action: { type: String, required: true, maxlength: 60 }, // "user.suspend"
  targetKind: text(20),
  targetId: ObjectId,
  targetName: text(120),
  targetUserId: ObjectId,
  result: { type: String, enum: ['success', 'denied', 'failed'], default: 'success' },
  note: text(500),
  detail: Mixed, // names of what changed, never passwords, tokens or cookies
  at: { type: Date, required: true, default: Date.now },
});
auditSchema.index({ at: -1 });
auditSchema.index({ actorId: 1, at: -1 });
auditSchema.index({ action: 1, at: -1 });
auditSchema.index({ targetId: 1, at: -1 });
auditSchema.index({ targetUserId: 1, at: -1 });

const refuse = () => {
  throw new Error('The audit log can only be added to.');
};
auditSchema.pre(
  [
    'updateOne',
    'updateMany',
    'findOneAndUpdate',
    'findOneAndReplace',
    'replaceOne',
    'findOneAndDelete',
    'deleteOne',
  ],
  refuse,
);
auditSchema.pre('save', function onlyNew() {
  if (!this.isNew) refuse();
});

export const AuditLog = mongoose.model('AuditLog', auditSchema);
