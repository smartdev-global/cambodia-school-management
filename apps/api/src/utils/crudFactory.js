import { parsePagination } from './pagination.js';
import { sendSuccess, sendPaginated, sendError } from './apiResponse.js';
import { invalidateCacheByPrefix, triggerNextRevalidate } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';
import { escapeRegex } from './validators.js';

const PROTECTED_BODY_FIELDS = new Set([
  '_id',
  'id',
  'deletedAt',
  'createdBy',
  'updatedBy',
  'passwordHash',
  'tokenVersion',
  'failedLoginAttempts',
  'lockUntil',
  'isSystem',
]);

function sanitizeBody(body = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) return {};
  const clean = {};
  for (const [key, val] of Object.entries(body)) {
    if (key.startsWith('$') || key.includes('.') || PROTECTED_BODY_FIELDS.has(key)) continue;
    clean[key] = val;
  }
  return clean;
}

function safeQueryString(val) {
  return typeof val === 'string' ? val.trim() : '';
}

export function createCrudHandlers({
  Model,
  resourceName,
  searchFields = [],
  defaultSort = { createdAt: -1 },
  populate = '',
  beforeCreate = null,
  beforeUpdate = null,
  afterMutation = null,
}) {
  return {
    list: async (req, res, next) => {
      try {
        const { page, limit, skip, search } = parsePagination(req.query);
        const filter = { deletedAt: null };

        const status = safeQueryString(req.query.status);
        const location = safeQueryString(req.query.location);
        const type = safeQueryString(req.query.type);
        const approvalStatus = safeQueryString(req.query.approvalStatus);
        const categoryId = safeQueryString(req.query.categoryId);
        const department = safeQueryString(req.query.department);
        const tuitionStatus = safeQueryString(req.query.tuitionStatus);
        const enrollmentStatus = safeQueryString(req.query.enrollmentStatus);
        const studyShift = safeQueryString(req.query.studyShift);
        const programTrack = safeQueryString(req.query.programTrack);
        const gradeLevel = safeQueryString(req.query.gradeLevel);

        if (status) filter.status = status;
        if (location) filter.location = location;
        if (type) filter.type = type;
        if (approvalStatus) filter.approvalStatus = approvalStatus;
        if (categoryId) filter.categoryId = categoryId;
        if (department) filter.department = department;
        if (tuitionStatus) filter.tuitionStatus = tuitionStatus;
        if (enrollmentStatus) filter.enrollmentStatus = enrollmentStatus;
        if (studyShift) filter.studyShift = studyShift;
        if (programTrack) filter.programTrack = programTrack;
        if (gradeLevel) filter.gradeLevel = gradeLevel;
        if (req.query.isPublicApproved === 'true' || req.query.isPublicApproved === 'false') {
          filter.isPublicApproved = req.query.isPublicApproved === 'true';
        }

        if (search && searchFields.length > 0) {
          const regex = new RegExp(escapeRegex(search), 'i');
          filter.$or = searchFields.map((f) => ({ [f]: regex }));
        }

        let query = Model.find(filter).sort(defaultSort).skip(skip).limit(limit);
        if (populate) query = query.populate(populate);

        const [items, total] = await Promise.all([query.lean(), Model.countDocuments(filter)]);
        return sendPaginated(res, items, total, page, limit);
      } catch (err) {
        return next(err);
      }
    },

    getById: async (req, res, next) => {
      try {
        let query = Model.findOne({ _id: req.params.id, deletedAt: null });
        if (populate) query = query.populate(populate);
        const doc = await query.lean();
        if (!doc) return sendError(res, `${resourceName} not found`, 404);
        return sendSuccess(res, doc);
      } catch (err) {
        return next(err);
      }
    },

    create: async (req, res, next) => {
      try {
        let payload = { ...sanitizeBody(req.body), createdBy: req.user?.id || null };
        if (beforeCreate) {
          payload = await beforeCreate(payload, req);
        }
        const created = await Model.create(payload);
        if (afterMutation) {
          await afterMutation(created, 'CREATE', req);
        }
        invalidateCacheByPrefix('public:');
        invalidateCacheByPrefix('admin:');
        if (resourceName === 'role' || resourceName === 'user') invalidateCacheByPrefix('auth:');
        triggerNextRevalidate(['cms', resourceName]);
        logAudit(req, 'CREATE', resourceName, created._id);
        return sendSuccess(res, created, `${resourceName} created`, 201);
      } catch (err) {
        return next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const existing = await Model.findOne({ _id: req.params.id, deletedAt: null });
        if (!existing) return sendError(res, `${resourceName} not found`, 404);

        let payload = { ...sanitizeBody(req.body), updatedBy: req.user?.id || null };
        if (beforeUpdate) {
          payload = await beforeUpdate(payload, existing, req);
        }
        Object.assign(existing, payload);
        await existing.save();

        if (afterMutation) {
          await afterMutation(existing, 'UPDATE', req);
        }
        invalidateCacheByPrefix('public:');
        invalidateCacheByPrefix('admin:');
        if (resourceName === 'role' || resourceName === 'user') invalidateCacheByPrefix('auth:');
        triggerNextRevalidate(['cms', resourceName]);
        logAudit(req, 'UPDATE', resourceName, existing._id);
        return sendSuccess(res, existing, `${resourceName} updated`);
      } catch (err) {
        return next(err);
      }
    },

    remove: async (req, res, next) => {
      try {
        const existing = await Model.findOne({ _id: req.params.id, deletedAt: null });
        if (!existing) return sendError(res, `${resourceName} not found`, 404);

        existing.deletedAt = new Date();
        existing.updatedBy = req.user?.id || null;
        await existing.save();

        invalidateCacheByPrefix('public:');
        invalidateCacheByPrefix('admin:');
        if (resourceName === 'role' || resourceName === 'user') invalidateCacheByPrefix('auth:');
        triggerNextRevalidate(['cms', resourceName]);
        logAudit(req, 'DELETE', resourceName, existing._id);
        return sendSuccess(res, null, `${resourceName} deleted`);
      } catch (err) {
        return next(err);
      }
    },
  };
}
