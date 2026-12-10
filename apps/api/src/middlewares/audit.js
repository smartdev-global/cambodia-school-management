import { AuditLog } from '../models/index.js';

export function logAudit(req, action, resource, resourceId = '', details = {}) {
  try {
    void AuditLog.create({
      userId: req.user?.id || null,
      userEmail: req.user?.email || '',
      action,
      resource,
      resourceId: String(resourceId || ''),
      details,
      ip: req.ip || '',
    }).catch(() => {});
  } catch {
    // Audit logging should not crash the primary request
  }
}
