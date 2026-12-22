import crypto from 'node:crypto';
import { z } from 'zod';
import { CareerJob, CareerApplication, TeacherStaff } from '../models/index.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination, ensureUniqueSlug } from '../utils/pagination.js';
import { sanitizeBilingualHtml } from '../utils/sanitize.js';
import { invalidateCacheByPrefix, triggerNextRevalidate } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';

function escapeRegex(value = '') {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function mapJobDeptToTeacherDept(jobDept) {
  if (jobDept === 'administration') return 'administration';
  if (jobDept === 'science_math' || jobDept === 'coding_ai') return 'high_school';
  return 'secondary';
}

export const careerJobSchema = z.object({
  title: z.object({
    en: z.string().trim().min(2, 'English job title is required'),
    km: z.string().trim().optional().default(''),
  }),
  slug: z.string().trim().optional(),
  department: z
    .enum(['stem_robotics', 'coding_ai', 'ict', 'science_math', 'languages', 'administration', 'other'])
    .optional()
    .default('stem_robotics'),
  employmentType: z.enum(['full_time', 'part_time', 'contract', 'internship']).optional().default('full_time'),
  experienceLevel: z.enum(['entry', 'mid', 'senior', 'lead']).optional().default('mid'),
  location: z
    .object({
      en: z.string().trim().optional().default(''),
      km: z.string().trim().optional().default(''),
    })
    .optional()
    .default({ en: '', km: '' }),
  salaryRange: z.string().trim().optional().default(''),
  summary: z
    .object({
      en: z.string().trim().optional().default(''),
      km: z.string().trim().optional().default(''),
    })
    .optional()
    .default({ en: '', km: '' }),
  description: z
    .object({
      en: z.string().optional().default(''),
      km: z.string().optional().default(''),
    })
    .optional()
    .default({ en: '', km: '' }),
  contentBlocks: z.array(z.any()).optional().default([]),
  requirements: z
    .object({
      en: z.string().optional().default(''),
      km: z.string().optional().default(''),
    })
    .optional()
    .default({ en: '', km: '' }),
  techStack: z.array(z.string().trim()).optional().default([]),
  openings: z.coerce.number().int().min(1).max(100).optional().default(1),
  deadline: z.string().nullable().optional(),
  coverImage: z.string().trim().optional().default(''),
  isFeatured: z.boolean().optional().default(false),
  status: z.enum(['draft', 'published', 'closed']).optional().default('draft'),
});

export const careerApplicationUpdateSchema = z.object({
  status: z
    .enum(['submitted', 'screening', 'interview_scheduled', 'demo_teaching', 'offered', 'hired', 'rejected'])
    .optional(),
  interviewDate: z.string().nullable().optional(),
  adminNotes: z.string().max(4000).optional(),
});

export async function getCareersOverview(_req, res, next) {
  try {
    const [openJobs, draftJobs, closedJobs, totalApplications, newApplications, interviewStage, hiredCount] =
      await Promise.all([
        CareerJob.countDocuments({ deletedAt: null, status: 'published' }),
        CareerJob.countDocuments({ deletedAt: null, status: 'draft' }),
        CareerJob.countDocuments({ deletedAt: null, status: 'closed' }),
        CareerApplication.countDocuments({ deletedAt: null }),
        CareerApplication.countDocuments({ deletedAt: null, status: 'submitted' }),
        CareerApplication.countDocuments({
          deletedAt: null,
          status: { $in: ['interview_scheduled', 'demo_teaching'] },
        }),
        CareerApplication.countDocuments({ deletedAt: null, status: 'hired' }),
      ]);

    return sendSuccess(res, {
      openJobs,
      draftJobs,
      closedJobs,
      totalApplications,
      newApplications,
      interviewStage,
      hiredCount,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listCareerJobs(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { deletedAt: null };
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.department) filter.department = String(req.query.department);
    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
      filter.$or = [{ 'title.en': regex }, { 'title.km': regex }, { techStack: regex }];
    }

    const [jobs, total] = await Promise.all([
      CareerJob.find(filter).sort({ isFeatured: -1, createdAt: -1 }).skip(skip).limit(limit).lean(),
      CareerJob.countDocuments(filter),
    ]);

    // Attach application counts per job
    const jobIds = jobs.map((j) => j._id);
    const counts = jobIds.length
      ? await CareerApplication.aggregate([
          { $match: { jobId: { $in: jobIds }, deletedAt: null } },
          { $group: { _id: '$jobId', count: { $sum: 1 } } },
        ])
      : [];
    const countMap = new Map(counts.map((c) => [String(c._id), c.count]));
    const items = jobs.map((j) => ({ ...j, applicationCount: countMap.get(String(j._id)) || 0 }));

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getCareerJobById(req, res, next) {
  try {
    const job = await CareerJob.findOne({ _id: req.params.id, deletedAt: null }).lean();
    if (!job) return sendError(res, 'Job posting not found', 404);
    return sendSuccess(res, job);
  } catch (err) {
    return next(err);
  }
}

export async function createCareerJob(req, res, next) {
  try {
    const payload = { ...req.body };
    const baseSlug = payload.slug || payload.title?.en || `job-${Date.now()}`;
    payload.slug = await ensureUniqueSlug(CareerJob, baseSlug);
    payload.description = sanitizeBilingualHtml(payload.description);
    payload.requirements = sanitizeBilingualHtml(payload.requirements);
    payload.techStack = (payload.techStack || []).map((s) => s.trim()).filter(Boolean);
    payload.deadline = payload.deadline ? new Date(payload.deadline) : null;
    if (payload.status === 'published' && !payload.publishedAt) {
      payload.publishedAt = new Date();
    }
    payload.createdBy = req.user?.id || null;

    const created = await CareerJob.create(payload);
    invalidateCacheByPrefix('public:');
    await triggerNextRevalidate(['cms', 'careers']);
    await logAudit(req, 'CREATE', 'career_job', created._id, { slug: created.slug });
    return sendSuccess(res, created, 'Job posting created', 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateCareerJob(req, res, next) {
  try {
    const existing = await CareerJob.findOne({ _id: req.params.id, deletedAt: null });
    if (!existing) return sendError(res, 'Job posting not found', 404);

    const payload = { ...req.body };
    if (payload.slug && payload.slug !== existing.slug) {
      payload.slug = await ensureUniqueSlug(CareerJob, payload.slug, existing._id);
    } else {
      delete payload.slug;
    }
    if (payload.description) payload.description = sanitizeBilingualHtml(payload.description);
    if (payload.requirements) payload.requirements = sanitizeBilingualHtml(payload.requirements);
    if (Array.isArray(payload.techStack)) {
      payload.techStack = payload.techStack.map((s) => s.trim()).filter(Boolean);
    }
    if (payload.deadline !== undefined) {
      payload.deadline = payload.deadline ? new Date(payload.deadline) : null;
    }
    if (payload.status === 'published' && !existing.publishedAt) {
      payload.publishedAt = new Date();
    }
    payload.updatedBy = req.user?.id || null;

    Object.assign(existing, payload);
    await existing.save();

    invalidateCacheByPrefix('public:');
    await triggerNextRevalidate(['cms', 'careers']);
    await logAudit(req, 'UPDATE', 'career_job', existing._id, { slug: existing.slug, status: existing.status });
    return sendSuccess(res, existing, 'Job posting updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteCareerJob(req, res, next) {
  try {
    const job = await CareerJob.findOne({ _id: req.params.id, deletedAt: null });
    if (!job) return sendError(res, 'Job posting not found', 404);
    job.deletedAt = new Date();
    job.updatedBy = req.user?.id || null;
    await job.save();

    invalidateCacheByPrefix('public:');
    await triggerNextRevalidate(['cms', 'careers']);
    await logAudit(req, 'DELETE', 'career_job', job._id, { slug: job.slug });
    return sendSuccess(res, null, 'Job posting deleted');
  } catch (err) {
    return next(err);
  }
}

export async function listCareerApplications(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = { deletedAt: null };
    if (req.query.jobId) filter.jobId = String(req.query.jobId);
    if (req.query.status) filter.status = String(req.query.status);
    if (req.query.q) {
      const regex = new RegExp(escapeRegex(String(req.query.q).trim()), 'i');
      filter.$or = [
        { fullName: regex },
        { email: regex },
        { phone: regex },
        { applicationCode: regex },
        { specialization: regex },
        { skills: regex },
      ];
    }

    const [items, total] = await Promise.all([
      CareerApplication.find(filter)
        .populate('jobId', 'title slug department')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CareerApplication.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getCareerApplicationById(req, res, next) {
  try {
    const appDoc = await CareerApplication.findOne({ _id: req.params.id, deletedAt: null })
      .populate('jobId', 'title slug department')
      .lean();
    if (!appDoc) return sendError(res, 'Application not found', 404);
    return sendSuccess(res, appDoc);
  } catch (err) {
    return next(err);
  }
}

export async function updateCareerApplication(req, res, next) {
  try {
    const appDoc = await CareerApplication.findOne({ _id: req.params.id, deletedAt: null });
    if (!appDoc) return sendError(res, 'Application not found', 404);

    if (req.body.status !== undefined) appDoc.status = req.body.status;
    if (req.body.interviewDate !== undefined) {
      appDoc.interviewDate = req.body.interviewDate ? new Date(req.body.interviewDate) : null;
    }
    if (req.body.adminNotes !== undefined) appDoc.adminNotes = req.body.adminNotes;
    appDoc.handledBy = req.user?.id || null;
    appDoc.updatedBy = req.user?.id || null;
    await appDoc.save();

    await logAudit(req, 'UPDATE', 'career_application', appDoc._id, {
      applicationCode: appDoc.applicationCode,
      status: appDoc.status,
    });
    return sendSuccess(res, appDoc, 'Application updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteCareerApplication(req, res, next) {
  try {
    const appDoc = await CareerApplication.findOne({ _id: req.params.id, deletedAt: null });
    if (!appDoc) return sendError(res, 'Application not found', 404);
    appDoc.deletedAt = new Date();
    appDoc.updatedBy = req.user?.id || null;
    await appDoc.save();

    await logAudit(req, 'DELETE', 'career_application', appDoc._id, { applicationCode: appDoc.applicationCode });
    return sendSuccess(res, null, 'Application deleted');
  } catch (err) {
    return next(err);
  }
}

export async function convertApplicationToTeacher(req, res, next) {
  try {
    const appDoc = await CareerApplication.findOne({ _id: req.params.id, deletedAt: null }).populate('jobId');
    if (!appDoc) return sendError(res, 'Application not found', 404);
    if (appDoc.convertedTeacherId) {
      return sendError(res, 'Candidate has already been converted to Teacher & Staff', 400);
    }

    const staffCode = `TCH-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const positionEn = appDoc.jobId?.title?.en || appDoc.jobTitle || 'Tech Instructor';
    const positionKm = appDoc.jobId?.title?.km || positionEn;
    const dept = mapJobDeptToTeacherDept(appDoc.jobId?.department);

    const teacher = await TeacherStaff.create({
      staffCode,
      fullName: { en: appDoc.fullName, km: appDoc.fullName },
      position: { en: positionEn, km: positionKm },
      department: dept,
      branchId: appDoc.jobId?.branchId || req.body?.branchId || null,
      salaryUsd: Math.max(Number(req.body?.salaryUsd || 0), 0),
      qualifications: {
        en: [appDoc.specialization, ...(appDoc.skills || [])].filter(Boolean).join(', '),
        km: [appDoc.specialization, ...(appDoc.skills || [])].filter(Boolean).join(', '),
      },
      email: appDoc.email,
      phone: appDoc.phone,
      isPublicApproved: false,
      isActive: true,
      createdBy: req.user?.id || null,
    });

    appDoc.convertedTeacherId = teacher._id;
    appDoc.status = 'hired';
    appDoc.handledBy = req.user?.id || null;
    await appDoc.save();

    invalidateCacheByPrefix('public:');
    await logAudit(req, 'CONVERT_TEACHER', 'career_application', appDoc._id, {
      staffCode: teacher.staffCode,
      teacherId: teacher._id,
    });

    return sendSuccess(res, { application: appDoc, teacher }, 'Candidate converted to Teacher & Staff', 201);
  } catch (err) {
    return next(err);
  }
}
