import { AuditLog } from './audit.model.js';

const SECRET = /pass|token|secret|cookie|hash|credential/i;

/** A second line of defence: a field with a telling name never reaches the log. */
const withoutSecrets = (detail) =>
  detail && Object.fromEntries(Object.entries(detail).filter(([key]) => !SECRET.test(key)));

/**
 * Adds one entry. The action has already happened, so a failure here is logged on the server instead of telling
 * the administrator that it did not.
 */
export async function recordAudit(actor, { targetName, detail, ...entry }) {
  try {
    await AuditLog.create({
      actorId: actor._id,
      actorName: actor.name,
      actorRole: actor.role,
      targetName: targetName?.slice(0, 120),
      detail: withoutSecrets(detail),
      ...entry,
    });
  } catch (err) {
    console.error(`Audit entry not saved (${entry.action}):`, err.message);
  }
}
