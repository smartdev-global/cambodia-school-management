import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import {
  WebsiteSettings,
  WebsiteMenu,
  WebsitePage,
  WebsitePageSection,
  WebsiteCategory,
  WebsiteContent,
  WebsiteBanner,
  WebsiteEvent,
  WebsiteGallery,
  WebsiteGalleryItem,
  WebsiteMedia,
  WebsiteDocument,
  WebsiteInquiry,
  WebsiteForm,
  WebsiteSeo,
  WebsiteRevision,
  WebsitePopup,
  StoredFile,
  CareerJob,
  CareerApplication,
  AuditLog,
  TeacherStaff,
  Student,
} from '../models/index.js';
import { createCrudHandlers } from '../utils/crudFactory.js';
import { sanitizeBilingualHtml } from '../utils/sanitize.js';
import { ensureUniqueSlug } from '../utils/pagination.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { isValidEmail, isValidPhone } from '../utils/validators.js';
import { getCache, setCache, invalidateCacheByPrefix, triggerNextRevalidate } from '../config/cache.js';
import { logAudit } from '../middlewares/audit.js';
import { uploadRoot } from '../middlewares/upload.js';
import { DEFAULT_FORM_TEMPLATES, FORM_FIELD_TYPES } from '../models/WebsiteForm.js';
import { syncCambodiaAddressesToDb } from '../utils/cambodiaAddress.js';
import { isCloudinaryConfigured, uploadToCloudinary, deleteFromCloudinary } from '../utils/cloudinary.js';

async function saveRevision(entityType, doc, userId) {
  const latest = await WebsiteRevision.findOne({ entityType, entityId: doc._id })
    .sort({ version: -1 })
    .lean();
  const nextVersion = (latest?.version || 0) + 1;
  await WebsiteRevision.create({
    entityType,
    entityId: doc._id,
    version: nextVersion,
    snapshot: doc.toObject(),
    changedBy: userId || null,
  });
}

export async function getWebsiteOverview(req, res, next) {
  try {
    const branchId = typeof req.query.branchId === 'string' && req.query.branchId.trim()
      ? req.query.branchId.trim()
      : '';
    const cacheKey = `admin:overview:${branchId || 'all'}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const branchScope = branchId ? { branchId } : {};

    const [
      menusTotal,
      pagesPublished,
      pagesDraft,
      contentsPublished,
      contentsPending,
      eventsTotal,
      galleriesTotal,
      mediaTotal,
      newInquiries,
      inquiriesTotal,
      teachersApproved,
      teachersTotal,
      studentsTotal,
      openJobs,
      newCareerApplications,
      recentLogs,
      upcomingEvents,
    ] = await Promise.all([
      WebsiteMenu.countDocuments({ deletedAt: null }),
      WebsitePage.countDocuments({ deletedAt: null, status: 'published' }),
      WebsitePage.countDocuments({ deletedAt: null, status: 'draft' }),
      WebsiteContent.countDocuments({ deletedAt: null, status: 'published' }),
      WebsiteContent.countDocuments({ deletedAt: null, approvalStatus: 'pending_review' }),
      WebsiteEvent.countDocuments({ deletedAt: null }),
      WebsiteGallery.countDocuments({ deletedAt: null }),
      WebsiteMedia.countDocuments({ deletedAt: null }),
      WebsiteInquiry.countDocuments({ status: 'new', deletedAt: null }),
      WebsiteInquiry.countDocuments({ deletedAt: null }),
      TeacherStaff.countDocuments({ deletedAt: null, isPublicApproved: true, ...branchScope }),
      TeacherStaff.countDocuments({ deletedAt: null, ...branchScope }),
      Student.countDocuments({ deletedAt: null, ...branchScope }),
      CareerJob.countDocuments({ deletedAt: null, status: 'published' }),
      CareerApplication.countDocuments({ deletedAt: null, status: 'submitted' }),
      AuditLog.find().sort({ createdAt: -1 }).limit(6).lean(),
      WebsiteEvent.find({
        deletedAt: null,
        $or: [
          { endDate: { $gte: startOfToday } },
          { endDate: null, startDate: { $gte: startOfToday } },
        ],
      })
        .sort({ startDate: 1 })
        .limit(3)
        .lean(),
    ]);

    const payload = {
      stats: {
        menusTotal,
        pagesPublished,
        pagesDraft,
        contentsPublished,
        contentsPending,
        eventsTotal,
        galleriesTotal,
        mediaTotal,
        newInquiries,
        inquiriesTotal,
        teachersApproved,
        teachersTotal,
        studentsTotal,
        openJobs,
        newCareerApplications,
      },
      recentLogs,
      upcomingEvents,
    };
    setCache(cacheKey, payload, 10);
    return sendSuccess(res, payload);
  } catch (err) {
    return next(err);
  }
}

// Menus
export const menuCrud = createCrudHandlers({
  Model: WebsiteMenu,
  resourceName: 'menu',
  searchFields: ['label.en', 'label.km', 'url'],
  defaultSort: { location: 1, order: 1 },
  populate: 'targetPageId targetCategoryId',
});

export async function reorderMenus(req, res, next) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return sendError(res, 'items array is required', 400);
    if (items.length > 0) {
      await WebsiteMenu.bulkWrite(
        items.map((item) => ({
          updateOne: {
            filter: { _id: item.id, deletedAt: null },
            update: {
              $set: {
                order: item.order,
                ...(item.parentId !== undefined ? { parentId: item.parentId || null } : {}),
              },
            },
          },
        }))
      );
    }
    invalidateCacheByPrefix('public:');
    invalidateCacheByPrefix('admin:');
    triggerNextRevalidate(['cms', 'menu']);
    logAudit(req, 'REORDER', 'menu', 'batch');
    return sendSuccess(res, null, 'Menus reordered');
  } catch (err) {
    return next(err);
  }
}

// Pages
export const pageCrud = createCrudHandlers({
  Model: WebsitePage,
  resourceName: 'page',
  searchFields: ['title.en', 'title.km', 'slug'],
  beforeCreate: async (payload) => {
    payload.slug = await ensureUniqueSlug(WebsitePage, payload.slug || payload.title?.en || payload.title?.km);
    if (payload.content) payload.content = sanitizeBilingualHtml(payload.content);
    if (payload.status === 'published' && !payload.publishedAt) payload.publishedAt = new Date();
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (typeof payload.slug === 'string') {
      payload.slug = payload.slug.trim().toLowerCase().replace(/^\/+|\/+$/g, '');
    }
    if (payload.content) payload.content = sanitizeBilingualHtml(payload.content);
    if (payload.status === 'published' && !payload.publishedAt) payload.publishedAt = new Date();
    return payload;
  },
  afterMutation: async (doc, _action, req) => {
    await saveRevision('page', doc, req.user?.id);
  },
});

export async function getPageRevisions(req, res, next) {
  try {
    const revisions = await WebsiteRevision.find({ entityType: 'page', entityId: req.params.id })
      .populate('changedBy', 'fullName email')
      .sort({ version: -1 })
      .lean();
    return sendSuccess(res, revisions);
  } catch (err) {
    return next(err);
  }
}

export async function restorePageRevision(req, res, next) {
  try {
    const rev = await WebsiteRevision.findOne({
      _id: req.params.revisionId,
      entityType: 'page',
      entityId: req.params.id,
    }).lean();
    if (!rev) return sendError(res, 'Revision not found', 404);

    const page = await WebsitePage.findOne({ _id: req.params.id, deletedAt: null });
    if (!page) return sendError(res, 'Page not found', 404);

    page.title = rev.snapshot.title;
    page.excerpt = rev.snapshot.excerpt;
    page.content = rev.snapshot.content;
    page.contentBlocks = rev.snapshot.contentBlocks || [];
    page.template = rev.snapshot.template;
    page.updatedBy = req.user?.id || null;
    await page.save();
    await saveRevision('page', page, req.user?.id);
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'page']);
    return sendSuccess(res, page, 'Revision restored');
  } catch (err) {
    return next(err);
  }
}

// Categories
export const categoryCrud = createCrudHandlers({
  Model: WebsiteCategory,
  resourceName: 'category',
  searchFields: ['name.en', 'name.km', 'slug'],
  defaultSort: { order: 1 },
  populate: 'parentId',
  beforeCreate: async (payload) => {
    payload.slug = await ensureUniqueSlug(WebsiteCategory, payload.slug || payload.name?.en || payload.name?.km);
    return payload;
  },
});

// Contents (Articles, News, Announcements)
function userHasPerm(req, perm) {
  if (req.user?.role?.slug === 'super-admin') return true;
  return Array.isArray(req.user?.permissions) && req.user.permissions.includes(perm);
}

export const contentCrud = createCrudHandlers({
  Model: WebsiteContent,
  resourceName: 'content',
  searchFields: ['title.en', 'title.km', 'slug'],
  populate: 'categoryId authorId',
  beforeCreate: async (payload, req) => {
    payload.slug = await ensureUniqueSlug(WebsiteContent, payload.slug || payload.title?.en || payload.title?.km);
    if (payload.body) payload.body = sanitizeBilingualHtml(payload.body);
    if (!payload.authorId) payload.authorId = req.user?.id || null;

    const wantsPublish = payload.status === 'published' || payload.status === 'scheduled';
    if (wantsPublish && !userHasPerm(req, 'website.content.publish')) {
      payload.status = 'draft';
    }
    if (payload.status === 'published') {
      if (payload.approvalStatus !== 'approved') {
        if (userHasPerm(req, 'website.content.approve')) {
          payload.approvalStatus = 'approved';
          payload.approvedBy = req.user?.id || null;
          payload.approvedAt = new Date();
        } else {
          const err = new Error('Content must be approved before publishing');
          err.statusCode = 403;
          throw err;
        }
      }
      if (!payload.publishedAt) payload.publishedAt = new Date();
    }
    return payload;
  },
  beforeUpdate: async (payload, existing, req) => {
    if (payload.body) payload.body = sanitizeBilingualHtml(payload.body);
    const nextStatus = payload.status ?? existing.status;
    const wantsPublish = nextStatus === 'published' || nextStatus === 'scheduled';
    if (payload.status && wantsPublish && !userHasPerm(req, 'website.content.publish')) {
      const err = new Error('Forbidden: insufficient permissions to publish content');
      err.statusCode = 403;
      throw err;
    }
    if (nextStatus === 'published') {
      const nextApproval = payload.approvalStatus ?? existing.approvalStatus;
      if (nextApproval !== 'approved') {
        if (userHasPerm(req, 'website.content.approve')) {
          payload.approvalStatus = 'approved';
          payload.approvedBy = req.user?.id || null;
          payload.approvedAt = new Date();
        } else {
          const err = new Error('Content must be approved before publishing');
          err.statusCode = 403;
          throw err;
        }
      }
      if (!payload.publishedAt && !existing.publishedAt) payload.publishedAt = new Date();
    }
    return payload;
  },
  afterMutation: async (doc, _action, req) => {
    await saveRevision('content', doc, req.user?.id);
  },
});

export async function submitContentForReview(req, res, next) {
  try {
    const content = await WebsiteContent.findOne({ _id: req.params.id, deletedAt: null });
    if (!content) return sendError(res, 'Content not found', 404);
    content.approvalStatus = 'pending_review';
    content.updatedBy = req.user?.id || null;
    await content.save();
    await logAudit(req, 'SUBMIT_REVIEW', 'content', content._id);
    return sendSuccess(res, content, 'Content submitted for review');
  } catch (err) {
    return next(err);
  }
}

export async function approveContent(req, res, next) {
  try {
    const content = await WebsiteContent.findOne({ _id: req.params.id, deletedAt: null });
    if (!content) return sendError(res, 'Content not found', 404);
    const { approvalStatus } = req.body;
    if (!['approved', 'rejected', 'pending_review'].includes(approvalStatus)) {
      return sendError(res, 'Invalid approvalStatus', 400);
    }
    content.approvalStatus = approvalStatus;
    if (approvalStatus === 'approved') {
      content.approvedBy = req.user?.id || null;
      content.approvedAt = new Date();
    }
    await content.save();
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'content']);
    await logAudit(req, 'APPROVE', 'content', content._id, { approvalStatus });
    return sendSuccess(res, content, `Content marked as ${approvalStatus}`);
  } catch (err) {
    return next(err);
  }
}

export async function publishContent(req, res, next) {
  try {
    const content = await WebsiteContent.findOne({ _id: req.params.id, deletedAt: null });
    if (!content) return sendError(res, 'Content not found', 404);
    const { status = 'published', publishedAt } = req.body || {};
    if (!['draft', 'published', 'scheduled'].includes(status)) {
      return sendError(res, 'Invalid status', 400);
    }
    content.status = status;
    if (status === 'published') {
      content.approvalStatus = 'approved';
      content.publishedAt = publishedAt ? new Date(publishedAt) : new Date();
    } else if (status === 'scheduled' && publishedAt) {
      content.publishedAt = new Date(publishedAt);
    }
    await content.save();
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'content']);
    await logAudit(req, 'PUBLISH', 'content', content._id, { status });
    return sendSuccess(res, content, `Content ${status}`);
  } catch (err) {
    return next(err);
  }
}

// Homepage Sections
const SECTION_TO_PAGE_SLUG = {
  mission_vision: 'mission-vision',
  about_school: 'about',
  school_facilities: 'facilities',
};

function escapeHtmlText(str = '') {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function formatRichOrPlainHtml(raw = '') {
  const val = String(raw || '').trim();
  if (!val) return '';
  if (/<[a-z][\s\S]*>/i.test(val)) return val;
  return val
    .split(/\n{2,}/)
    .map((para) => `<p>${escapeHtmlText(para).replace(/\n/g, '<br />')}</p>`)
    .join('');
}

function buildSyncedSectionHtml(section, lang) {
  const parts = [];
  const desc = formatRichOrPlainHtml(section.description?.[lang] || '');
  if (desc) parts.push(desc);

  if (Array.isArray(section.items) && section.items.length > 0 && section.sectionType !== 'about_school') {
    for (const item of section.items) {
      const title = lang === 'km' ? (item.titleKm || item.titleEn || '') : (item.titleEn || item.titleKm || '');
      const body = lang === 'km'
        ? (item.textKm || item.descKm || item.textEn || item.descEn || '')
        : (item.textEn || item.descEn || item.textKm || item.descKm || '');
      if (title) parts.push(`<h3>${escapeHtmlText(title)}</h3>`);
      if (body) parts.push(formatRichOrPlainHtml(body));
    }
  }
  return parts.join('');
}

async function syncSectionToLinkedPage(section) {
  const targetSlug = SECTION_TO_PAGE_SLUG[section?.sectionType];
  if (!targetSlug) return;

  const page = await WebsitePage.findOne({ slug: targetSlug, deletedAt: null });
  if (!page) return;

  const nextEn = buildSyncedSectionHtml(section, 'en');
  const nextKm = buildSyncedSectionHtml(section, 'km');

  if (section.title?.en || section.title?.km) {
    page.title = {
      en: section.title?.en || page.title?.en || '',
      km: section.title?.km || page.title?.km || '',
    };
  }
  if (section.subtitle?.en || section.subtitle?.km) {
    page.excerpt = {
      en: section.subtitle?.en || page.excerpt?.en || '',
      km: section.subtitle?.km || page.excerpt?.km || '',
    };
  }
  if (nextEn || nextKm) {
    page.content = sanitizeBilingualHtml({
      en: nextEn || page.content?.en || '',
      km: nextKm || page.content?.km || '',
    });
  }
  if (section.imageUrl) {
    page.bannerImage = section.imageUrl;
  }
  await page.save();
  triggerNextRevalidate(['cms', 'page', 'homepage']);
}

export const sectionCrud = createCrudHandlers({
  Model: WebsitePageSection,
  resourceName: 'homepage-section',
  searchFields: ['sectionType', 'title.en', 'title.km'],
  defaultSort: { order: 1 },
  beforeCreate: async (payload) => {
    if (payload.description) payload.description = sanitizeBilingualHtml(payload.description);
    return payload;
  },
  beforeUpdate: async (payload) => {
    if (payload.description) payload.description = sanitizeBilingualHtml(payload.description);
    return payload;
  },
  afterMutation: async (doc, action) => {
    if (action === 'CREATE' || action === 'UPDATE') {
      await syncSectionToLinkedPage(doc);
    }
  },
});

export async function reorderSections(req, res, next) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return sendError(res, 'items array is required', 400);
    if (items.length > 0) {
      await WebsitePageSection.bulkWrite(
        items.map((item) => ({
          updateOne: {
            filter: { _id: item.id, deletedAt: null },
            update: { $set: { order: item.order } },
          },
        }))
      );
    }
    invalidateCacheByPrefix('public:');
    invalidateCacheByPrefix('admin:');
    triggerNextRevalidate(['cms', 'homepage']);
    return sendSuccess(res, null, 'Homepage sections reordered');
  } catch (err) {
    return next(err);
  }
}

// Banners, Events, Documents, SEO
export const bannerCrud = createCrudHandlers({
  Model: WebsiteBanner,
  resourceName: 'banner',
  searchFields: ['title.en', 'title.km', 'subtitle.en', 'subtitle.km'],
  defaultSort: { order: 1 },
});

export async function reorderBanners(req, res, next) {
  try {
    const { items } = req.body;
    if (!Array.isArray(items)) return sendError(res, 'items array is required', 400);
    if (items.length > 0) {
      await WebsiteBanner.bulkWrite(
        items.map((item) => ({
          updateOne: {
            filter: { _id: item.id, deletedAt: null },
            update: { $set: { order: item.order } },
          },
        }))
      );
    }
    invalidateCacheByPrefix('public:');
    invalidateCacheByPrefix('admin:');
    triggerNextRevalidate(['cms', 'homepage']);
    return sendSuccess(res, null, 'Banners reordered');
  } catch (err) {
    return next(err);
  }
}

export const eventCrud = createCrudHandlers({
  Model: WebsiteEvent,
  resourceName: 'event',
  searchFields: ['title.en', 'title.km', 'slug'],
  defaultSort: { startDate: 1 },
  beforeCreate: async (payload) => {
    payload.slug = await ensureUniqueSlug(WebsiteEvent, payload.slug || payload.title?.en || payload.title?.km);
    return payload;
  },
});

export const documentCrud = createCrudHandlers({
  Model: WebsiteDocument,
  resourceName: 'document',
  searchFields: ['title.en', 'title.km'],
});

export const seoCrud = createCrudHandlers({
  Model: WebsiteSeo,
  resourceName: 'seo',
  searchFields: ['routeKey', 'metaTitle.en', 'metaTitle.km'],
});

export const popupCrud = createCrudHandlers({
  Model: WebsitePopup,
  resourceName: 'popup',
  searchFields: ['targetSection', 'title.en', 'title.km'],
  defaultSort: { order: 1, createdAt: -1 },
});

// Galleries & Items
export const galleryCrud = createCrudHandlers({
  Model: WebsiteGallery,
  resourceName: 'gallery',
  searchFields: ['title.en', 'title.km', 'slug'],
  defaultSort: { order: 1, createdAt: -1 },
  beforeCreate: async (payload) => {
    payload.slug = await ensureUniqueSlug(WebsiteGallery, payload.slug || payload.title?.en || payload.title?.km);
    return payload;
  },
});

export async function listGalleryItems(req, res, next) {
  try {
    const items = await WebsiteGalleryItem.find({ galleryId: req.params.id, deletedAt: null })
      .sort({ order: 1 })
      .lean();
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

export async function addGalleryItem(req, res, next) {
  try {
    const created = await WebsiteGalleryItem.create({
      ...req.body,
      galleryId: req.params.id,
      createdBy: req.user?.id || null,
    });
    invalidateCacheByPrefix('public:');
    return sendSuccess(res, created, 'Gallery item added', 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateGalleryItem(req, res, next) {
  try {
    const { mediaUrl, videoEmbedUrl, caption, order } = req.body;
    const updates = {};
    if (mediaUrl !== undefined) updates.mediaUrl = mediaUrl;
    if (videoEmbedUrl !== undefined) updates.videoEmbedUrl = videoEmbedUrl;
    if (caption !== undefined) updates.caption = caption;
    if (order !== undefined) updates.order = order;

    const updated = await WebsiteGalleryItem.findOneAndUpdate(
      { _id: req.params.itemId, galleryId: req.params.id, deletedAt: null },
      updates,
      { new: true, runValidators: true }
    );
    if (!updated) return sendError(res, 'Gallery item not found', 404);
    invalidateCacheByPrefix('public:');
    return sendSuccess(res, updated, 'Gallery item updated');
  } catch (err) {
    return next(err);
  }
}

export async function removeGalleryItem(req, res, next) {
  try {
    await WebsiteGalleryItem.updateOne(
      { _id: req.params.itemId, galleryId: req.params.id },
      { deletedAt: new Date() }
    );
    invalidateCacheByPrefix('public:');
    return sendSuccess(res, null, 'Gallery item removed');
  } catch (err) {
    return next(err);
  }
}

// Media Library
export const mediaCrud = createCrudHandlers({
  Model: WebsiteMedia,
  resourceName: 'media',
  searchFields: ['originalName', 'folder'],
});

export async function uploadMedia(req, res, next) {
  try {
    if (!req.file) return sendError(res, 'File is required', 400);
    const folder = req.body.folder || 'general';
    let url = `/uploads/${req.file.filename}`;
    let cloudinaryPublicId = '';
    let resourceType = '';

    if (isCloudinaryConfigured() && req.file.mimetype !== 'application/pdf') {
      try {
        const uploaded = await uploadToCloudinary(req.file.buffer, {
          mimeType: req.file.mimetype,
          folder,
          originalName: req.file.originalname,
        });
        url = uploaded.url;
        cloudinaryPublicId = uploaded.publicId;
        resourceType = uploaded.resourceType;
      } catch (cloudErr) {
        console.warn('Cloudinary upload fallback to MongoDB StoredFile:', cloudErr.message);
        await StoredFile.create({
          filename: req.file.filename,
          mimeType: req.file.mimetype,
          size: req.file.size,
          data: req.file.buffer,
        });
      }
    } else {
      await StoredFile.create({
        filename: req.file.filename,
        mimeType: req.file.mimetype,
        size: req.file.size,
        data: req.file.buffer,
      });
    }

    const media = await WebsiteMedia.create({
      filename: req.file.filename,
      originalName: req.file.originalname,
      mimeType: req.file.mimetype,
      size: req.file.size,
      url,
      cloudinaryPublicId,
      resourceType,
      folder,
      alt: { km: req.body.altKm || '', en: req.body.altEn || '' },
      createdBy: req.user?.id || null,
    });
    await logAudit(req, 'UPLOAD', 'media', media._id, { filename: req.file.filename, url });
    return sendSuccess(res, media, 'File uploaded', 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateMediaItem(req, res, next) {
  try {
    const media = await WebsiteMedia.findOne({ _id: req.params.id, deletedAt: null });
    if (!media) return sendError(res, 'Media not found', 404);

    if (req.file) {
      const oldPath = path.join(uploadRoot, media.filename);
      if (fs.existsSync(oldPath)) {
        fs.unlinkSync(oldPath);
      }
      await StoredFile.deleteOne({ filename: media.filename });
      if (media.cloudinaryPublicId) {
        await deleteFromCloudinary(media.cloudinaryPublicId, media.resourceType || 'image');
      }

      if (isCloudinaryConfigured() && req.file.mimetype !== 'application/pdf') {
        try {
          const uploaded = await uploadToCloudinary(req.file.buffer, {
            mimeType: req.file.mimetype,
            folder: req.body.folder || media.folder || 'general',
            originalName: req.file.originalname,
          });
          media.url = uploaded.url;
          media.cloudinaryPublicId = uploaded.publicId;
          media.resourceType = uploaded.resourceType;
        } catch (cloudErr) {
          console.warn('Cloudinary update fallback to MongoDB StoredFile:', cloudErr.message);
          await StoredFile.create({
            filename: req.file.filename,
            mimeType: req.file.mimetype,
            size: req.file.size,
            data: req.file.buffer,
          });
          media.url = `/uploads/${req.file.filename}`;
          media.cloudinaryPublicId = '';
          media.resourceType = '';
        }
      } else {
        await StoredFile.create({
          filename: req.file.filename,
          mimeType: req.file.mimetype,
          size: req.file.size,
          data: req.file.buffer,
        });
        media.url = `/uploads/${req.file.filename}`;
        media.cloudinaryPublicId = '';
        media.resourceType = '';
      }

      media.filename = req.file.filename;
      media.mimeType = req.file.mimetype;
      media.size = req.file.size;
      if (!req.body.originalName) {
        media.originalName = req.file.originalname;
      }
    }

    if (typeof req.body.originalName === 'string' && req.body.originalName.trim()) {
      media.originalName = req.body.originalName.trim();
    }
    if (typeof req.body.folder === 'string' && req.body.folder.trim()) {
      media.folder = req.body.folder.trim();
    }
    media.updatedBy = req.user?.id || null;
    await media.save();

    invalidateCacheByPrefix('public:');
    await logAudit(req, 'UPDATE', 'media', media._id, { originalName: media.originalName });
    return sendSuccess(res, media, 'Media updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteMediaFile(req, res, next) {
  try {
    const media = await WebsiteMedia.findOne({ _id: req.params.id, deletedAt: null });
    if (!media) return sendError(res, 'Media not found', 404);
    const filePath = path.join(uploadRoot, media.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    await StoredFile.deleteOne({ filename: media.filename });
    if (media.cloudinaryPublicId) {
      await deleteFromCloudinary(media.cloudinaryPublicId, media.resourceType || 'image');
    }
    media.deletedAt = new Date();
    await media.save();
    invalidateCacheByPrefix('public:');
    await logAudit(req, 'DELETE', 'media', media._id, { filename: media.filename });
    return sendSuccess(res, null, 'Media deleted');
  } catch (err) {
    return next(err);
  }
}

// Settings
export async function getAdminSettings(_req, res, next) {
  try {
    const settings = await WebsiteSettings.findOne({ key: 'default', deletedAt: null }).lean();
    return sendSuccess(res, settings || {});
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminSettings(req, res, next) {
  try {
    if (req.body.email && !isValidEmail(req.body.email)) {
      return sendError(res, 'Please enter a valid contact email address', 400);
    }
    if (req.body.phone && !isValidPhone(req.body.phone)) {
      return sendError(res, 'Please enter a valid school phone number', 400);
    }
    const cleanSettings = {};
    for (const [k, v] of Object.entries(req.body || {})) {
      if (k.startsWith('$') || k.includes('.') || ['_id', 'id', 'key', 'deletedAt', 'createdBy'].includes(k)) continue;
      cleanSettings[k] = v;
    }
    const updated = await WebsiteSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: { ...cleanSettings, key: 'default', updatedBy: req.user?.id || null } },
      { new: true, upsert: true }
    );
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'settings']);
    await logAudit(req, 'UPDATE', 'settings', updated._id);
    return sendSuccess(res, updated, 'Website settings saved');
  } catch (err) {
    return next(err);
  }
}

// Inquiries
export const inquiryUpdateSchema = z.object({
  status: z.enum(['new', 'in_progress', 'resolved']).optional(),
  reviewStatus: z.enum(['submitted', 'under_review', 'interview_scheduled', 'approved', 'waitlisted', 'rejected']).optional(),
  interviewDate: z.string().nullable().optional(),
  adminNotes: z.string().max(3000).optional(),
  handledBy: z.string().nullable().optional(),
});

export const inquiryCrud = createCrudHandlers({
  Model: WebsiteInquiry,
  resourceName: 'inquiry',
  searchFields: ['fullName', 'email', 'phone', 'subject', 'studentName', 'applicationCode', 'convertedStudentCode'],
});

export async function getContentRevisions(req, res, next) {
  try {
    const revisions = await WebsiteRevision.find({ entityType: 'content', entityId: req.params.id })
      .populate('changedBy', 'fullName email')
      .sort({ version: -1 })
      .limit(100)
      .lean();
    return sendSuccess(res, revisions);
  } catch (err) {
    return next(err);
  }
}

export async function restoreContentRevision(req, res, next) {
  try {
    const rev = await WebsiteRevision.findOne({
      _id: req.params.revisionId,
      entityType: 'content',
      entityId: req.params.id,
    }).lean();
    if (!rev) return sendError(res, 'Revision not found', 404);

    const content = await WebsiteContent.findOne({ _id: req.params.id, deletedAt: null });
    if (!content) return sendError(res, 'Content not found', 404);

    content.title = rev.snapshot.title;
    content.excerpt = rev.snapshot.excerpt;
    content.body = rev.snapshot.body;
    content.contentBlocks = rev.snapshot.contentBlocks || [];
    content.updatedBy = req.user?.id || null;
    await content.save();
    await saveRevision('content', content, req.user?.id);
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'content']);
    return sendSuccess(res, content, 'Content revision restored');
  } catch (err) {
    return next(err);
  }
}

export async function convertInquiryToStudent(req, res, next) {
  try {
    const inquiry = await WebsiteInquiry.findOne({ _id: req.params.id, deletedAt: null });
    if (!inquiry) return sendError(res, 'Inquiry not found', 404);
    if (inquiry.convertedStudentId) {
      return sendError(res, `Already converted to student ${inquiry.convertedStudentCode || ''}`.trim(), 400);
    }

    const details = inquiry.enrollmentDetails || {};
    const studentNameEn = details.studentNameEn?.trim() || inquiry.studentName?.trim() || inquiry.fullName;
    const studentNameKm = details.studentNameKm?.trim() || studentNameEn;
    const validGender = ['male', 'female', 'other'].includes(details.gender) ? details.gender : 'female';
    const validShift = ['morning', 'afternoon', 'full_day'].includes(details.studyShift) ? details.studyShift : 'full_day';
    const parsedDob = details.dateOfBirth ? new Date(details.dateOfBirth) : null;

    const student = await Student.create({
      studentCode: `STU-${new Date().getFullYear()}-${String(Date.now()).slice(-5)}`,
      fullNameKm: studentNameKm,
      fullNameEn: studentNameEn,
      gender: validGender,
      dateOfBirth: parsedDob && !Number.isNaN(parsedDob.getTime()) ? parsedDob : null,
      gradeLevel: inquiry.gradeApplying || details.programTitle || 'Grade 1',
      studyShift: validShift,
      ...(details.branchId ? { branchId: details.branchId } : {}),
      ...(details.cambodiaAddress ? { cambodiaAddress: details.cambodiaAddress } : {}),
      guardianName: inquiry.fullName,
      guardianPhone: inquiry.phone,
      tuitionStatus: 'unpaid',
      enrollmentStatus: 'active',
      createdBy: req.user?.id || null,
    });

    inquiry.status = 'resolved';
    inquiry.reviewStatus = 'approved';
    inquiry.convertedStudentId = student._id;
    inquiry.convertedStudentCode = student.studentCode;
    inquiry.handledBy = req.user?.id || null;
    inquiry.adminNotes = `${inquiry.adminNotes ? `${inquiry.adminNotes}\n` : ''}Converted to student ${student.studentCode}`.trim();
    await inquiry.save();

    await logAudit(req, 'CONVERT_TO_STUDENT', 'inquiry', inquiry._id, { studentId: student._id, studentCode: student.studentCode });
    return sendSuccess(res, { inquiry, student }, 'Inquiry converted to student record', 201);
  } catch (err) {
    return next(err);
  }
}

// Dynamic Forms
const bilingualOptionalSchema = z.object({
  km: z.string().optional().default(''),
  en: z.string().optional().default(''),
});

const formFieldOptionSchema = z.object({
  value: z.string().min(1).max(120),
  label: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
});

const formFieldSchema = z.object({
  id: z.string().min(1).max(120),
  name: z.string().min(1).max(120),
  type: z.enum(FORM_FIELD_TYPES).default('short_text'),
  label: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
  placeholder: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
  required: z.boolean().optional().default(false),
  width: z.enum(['half', 'full']).optional().default('half'),
  options: z.array(formFieldOptionSchema).optional().default([]),
  sortOrder: z.number().int().optional().default(0),
});

export const websiteFormSchema = z.object({
  slug: z.string().max(120).optional().default(''),
  title: z.object({
    km: z.string().optional().default(''),
    en: z.string().min(1, 'Form title (EN) is required'),
  }),
  description: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
  submitLabel: bilingualOptionalSchema.optional().default({ km: '', en: 'Submit Inquiry' }),
  successTitle: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
  successMessage: bilingualOptionalSchema.optional().default({ km: '', en: '' }),
  inquiryType: z.enum(['contact', 'admission', 'custom']).optional().default('custom'),
  status: z.enum(['active', 'inactive']).optional().default('active'),
  fields: z.array(formFieldSchema).min(1, 'At least one form field is required'),
});

export async function ensureDefaultForms() {
  for (const [slug, tpl] of Object.entries(DEFAULT_FORM_TEMPLATES)) {
    const existing = await WebsiteForm.findOne({ slug, deletedAt: null }).lean();
    if (!existing) {
      await WebsiteForm.create(tpl);
    }
  }
}

export async function listForms(req, res, next) {
  try {
    await ensureDefaultForms();
    const forms = await WebsiteForm.find({ deletedAt: null })
      .sort({ isSystem: -1, updatedAt: -1 })
      .lean();
    return sendSuccess(res, forms);
  } catch (err) {
    return next(err);
  }
}

export async function getFormById(req, res, next) {
  try {
    const form = await WebsiteForm.findOne({ _id: req.params.id, deletedAt: null }).lean();
    if (!form) return sendError(res, 'Form not found', 404);
    return sendSuccess(res, form);
  } catch (err) {
    return next(err);
  }
}

export async function createForm(req, res, next) {
  try {
    const payload = { ...req.body };
    payload.slug = await ensureUniqueSlug(WebsiteForm, payload.slug || payload.title.en);
    payload.fields = (payload.fields || []).map((f, idx) => ({ ...f, sortOrder: idx }));
    payload.createdBy = req.user?.id || null;
    payload.updatedBy = req.user?.id || null;
    const created = await WebsiteForm.create(payload);
    await logAudit(req, 'CREATE_FORM', 'form', created._id, { slug: created.slug });
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'forms']);
    return sendSuccess(res, created, 'Dynamic form created', 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateForm(req, res, next) {
  try {
    const form = await WebsiteForm.findOne({ _id: req.params.id, deletedAt: null });
    if (!form) return sendError(res, 'Form not found', 404);

    const payload = { ...req.body };
    if (!form.isSystem && payload.slug && payload.slug !== form.slug) {
      payload.slug = await ensureUniqueSlug(WebsiteForm, payload.slug, form._id);
    } else {
      delete payload.slug;
    }
    payload.fields = (payload.fields || []).map((f, idx) => ({ ...f, sortOrder: idx }));
    payload.updatedBy = req.user?.id || null;

    Object.assign(form, payload);
    await form.save();
    await logAudit(req, 'UPDATE_FORM', 'form', form._id, { slug: form.slug });
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'forms']);
    return sendSuccess(res, form, 'Dynamic form updated');
  } catch (err) {
    return next(err);
  }
}

export async function resetFormTemplate(req, res, next) {
  try {
    const form = await WebsiteForm.findOne({ _id: req.params.id, deletedAt: null });
    if (!form) return sendError(res, 'Form not found', 404);
    const tpl = DEFAULT_FORM_TEMPLATES[form.slug];
    if (!tpl) {
      return sendError(res, 'No built-in template exists for this custom form', 400);
    }
    form.title = tpl.title;
    form.description = tpl.description;
    form.submitLabel = tpl.submitLabel;
    form.successTitle = tpl.successTitle;
    form.successMessage = tpl.successMessage;
    form.fields = tpl.fields;
    form.status = 'active';
    form.updatedBy = req.user?.id || null;
    await form.save();
    await logAudit(req, 'RESET_FORM_TEMPLATE', 'form', form._id, { slug: form.slug });
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'forms']);
    return sendSuccess(res, form, 'Form template reset to default');
  } catch (err) {
    return next(err);
  }
}

export async function deleteForm(req, res, next) {
  try {
    const form = await WebsiteForm.findOne({ _id: req.params.id, deletedAt: null });
    if (!form) return sendError(res, 'Form not found', 404);
    if (form.isSystem) {
      return sendError(res, 'Built-in system forms cannot be deleted. You can edit or reset them instead.', 400);
    }
    form.deletedAt = new Date();
    form.updatedBy = req.user?.id || null;
    await form.save();
    await logAudit(req, 'DELETE_FORM', 'form', form._id, { slug: form.slug });
    invalidateCacheByPrefix('public:');
    triggerNextRevalidate(['cms', 'forms']);
    return sendSuccess(res, { id: form._id }, 'Dynamic form deleted');
  } catch (err) {
    return next(err);
  }
}

export async function syncCambodiaAddresses(req, res, next) {
  try {
    const result = await syncCambodiaAddressesToDb();
    await logAudit(req, 'SYNC_CAMBODIA_ADDRESSES', 'cambodia_address', null, result);
    return sendSuccess(res, result, `Synced ${result.count} Cambodia address records into database`);
  } catch (err) {
    return next(err);
  }
}
