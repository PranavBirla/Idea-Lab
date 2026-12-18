import { AuditLog } from '../models/AuditLog.js';

export async function recordAuditLog({
  actor,
  action,
  targetType,
  targetId,
  details = {},
  ipAddress = '',
}) {
  if (!actor) return null;
  try {
    return await AuditLog.create({
      actor: actor._id || actor.id,
      actorRole: actor.role || 'ADMIN',
      action,
      targetType,
      targetId: String(targetId),
      details,
      ipAddress,
    });
  } catch (err) {
    console.error('[AUDIT_LOG_ERROR]', err.message);
    return null;
  }
}

