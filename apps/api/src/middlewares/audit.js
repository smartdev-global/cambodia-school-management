import { AuditLog } from '../models/index.js';

export async function logAudit(req, action, resource, resourceId = '', details = {}) {
  try {
    await AuditLog.create({
      userId: req.user?.id || null,
      userEmail: req.user?.email || '',
      action,
      resource,
      resourceId: String(resourceId || ''),
      details,
      ip: req.ip || '',
    });
  } catch {
    // Audit logging should not crash the primary request
  }
}
