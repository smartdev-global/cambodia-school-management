import { parsePagination } from './pagination.js';
import { sendSuccess, sendPaginated, sendError } from './apiResponse.js';
import { invalidateCacheByPrefix, triggerNextRevalidate } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';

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

        if (req.query.status) filter.status = req.query.status;
        if (req.query.location) filter.location = req.query.location;
        if (req.query.type) filter.type = req.query.type;
        if (req.query.approvalStatus) filter.approvalStatus = req.query.approvalStatus;
        if (req.query.categoryId) filter.categoryId = req.query.categoryId;
        if (req.query.department) filter.department = req.query.department;
        if (req.query.tuitionStatus) filter.tuitionStatus = req.query.tuitionStatus;
        if (req.query.enrollmentStatus) filter.enrollmentStatus = req.query.enrollmentStatus;
        if (req.query.studyShift) filter.studyShift = req.query.studyShift;
        if (req.query.programTrack) filter.programTrack = req.query.programTrack;
        if (req.query.gradeLevel) filter.gradeLevel = req.query.gradeLevel;
        if (req.query.isPublicApproved === 'true' || req.query.isPublicApproved === 'false') {
          filter.isPublicApproved = req.query.isPublicApproved === 'true';
        }

        if (search && searchFields.length > 0) {
          const regex = new RegExp(search, 'i');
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
        let payload = { ...req.body, createdBy: req.user?.id || null };
        if (beforeCreate) {
          payload = await beforeCreate(payload, req);
        }
        const created = await Model.create(payload);
        if (afterMutation) {
          await afterMutation(created, 'CREATE', req);
        }
        invalidateCacheByPrefix('public:');
        triggerNextRevalidate(['cms', resourceName]);
        await logAudit(req, 'CREATE', resourceName, created._id);
        return sendSuccess(res, created, `${resourceName} created`, 201);
      } catch (err) {
        return next(err);
      }
    },

    update: async (req, res, next) => {
      try {
        const existing = await Model.findOne({ _id: req.params.id, deletedAt: null });
        if (!existing) return sendError(res, `${resourceName} not found`, 404);

        let payload = { ...req.body, updatedBy: req.user?.id || null };
        if (beforeUpdate) {
          payload = await beforeUpdate(payload, existing, req);
        }
        Object.assign(existing, payload);
        await existing.save();

        if (afterMutation) {
          await afterMutation(existing, 'UPDATE', req);
        }
        invalidateCacheByPrefix('public:');
        triggerNextRevalidate(['cms', resourceName]);
        await logAudit(req, 'UPDATE', resourceName, existing._id);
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
        triggerNextRevalidate(['cms', resourceName]);
        await logAudit(req, 'DELETE', resourceName, existing._id);
        return sendSuccess(res, null, `${resourceName} deleted`);
      } catch (err) {
        return next(err);
      }
    },
  };
}
