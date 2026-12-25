import crypto from 'node:crypto';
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
  WebsiteDocument,
  WebsiteInquiry,
  WebsiteForm,
  WebsiteSeo,
  WebsitePopup,
  TeacherStaff,
  CareerJob,
  CareerApplication,
  StoredFile,
  SchoolBranch,
  GradeLevel,
  Certificate,
  Student,
  StudentAttendance,
  StudentScore,
  ClassTimetableSlot,
  TuitionInvoice,
  LeaveRequest,
} from '../models/index.js';
import { DEFAULT_FORM_TEMPLATES } from '../models/WebsiteForm.js';
import { getCache, setCache } from '../config/cache.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { isValidEmail, isValidPhone } from '../utils/validators.js';
import { getCambodiaAddressIndex, reverseGeocodeCambodia } from '../utils/cambodiaAddress.js';
import { isCloudinaryConfigured, uploadToCloudinary, fetchSignedCloudinaryPdf } from '../utils/cloudinary.js';

function isPublishedNowFilter() {
  const now = new Date();
  return {
    deletedAt: null,
    $or: [
      { status: 'published' },
      { status: 'scheduled', publishedAt: { $lte: now } },
    ],
  };
}

function buildMenuTree(items) {
  const map = new Map();
  const roots = [];

  for (const item of items) {
    let resolvedUrl = item.url || '/';
    if (item.linkType === 'internal_page' && item.targetPageId?.slug) {
      const pageSlug = String(item.targetPageId.slug);
      resolvedUrl = pageSlug.startsWith('programs-')
        ? `/programs/${pageSlug.replace(/^programs-/, '')}`
        : `/${pageSlug}`;
    } else if (item.linkType === 'category' && item.targetCategoryId?.slug) {
      resolvedUrl = `/news?category=${item.targetCategoryId.slug}`;
    }
    map.set(String(item._id), {
      ...item,
      resolvedUrl,
      children: [],
    });
  }

  for (const node of map.values()) {
    if (node.parentId && map.has(String(node.parentId))) {
      map.get(String(node.parentId)).children.push(node);
    } else {
      roots.push(node);
    }
  }

  const sortRec = (list) => {
    list.sort((a, b) => (a.order || 0) - (b.order || 0));
    list.forEach((n) => sortRec(n.children));
  };
  sortRec(roots);
  return roots;
}

export async function getPublicSettings(_req, res, next) {
  try {
    const cacheKey = 'public:settings';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const settings = await WebsiteSettings.findOne({ key: 'default', deletedAt: null }).lean();
    setCache(cacheKey, settings || {});
    return sendSuccess(res, settings || {});
  } catch (err) {
    return next(err);
  }
}

export async function getPublicMenus(req, res, next) {
  try {
    const location = req.query.location;
    const cacheKey = `public:menus:${location || 'all'}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const filter = { deletedAt: null, status: 'published', isVisible: true };
    if (location === 'header' || location === 'footer' || location === 'footer_explore') {
      filter.location = location;
    }

    const [items, settings] = await Promise.all([
      WebsiteMenu.find(filter)
        .populate('targetPageId', 'slug title')
        .populate('targetCategoryId', 'slug name')
        .sort({ order: 1 })
        .lean(),
      WebsiteSettings.findOne({ key: 'default', deletedAt: null }).select('careersEnabled').lean(),
    ]);

    const careersEnabled = settings?.careersEnabled !== false;
    const isCareersItem = (node) =>
      String(node?.url || '').replace(/\/+$/, '') === '/careers' ||
      String(node?.resolvedUrl || '').replace(/\/+$/, '') === '/careers';

    let tree = buildMenuTree(items);
    if (!careersEnabled) {
      tree = tree
        .filter((item) => !isCareersItem(item))
        .map((item) => ({
          ...item,
          children: (item.children || []).filter((child) => !isCareersItem(child)),
        }));
    }

    setCache(cacheKey, tree);
    return sendSuccess(res, tree);
  } catch (err) {
    return next(err);
  }
}

let partnersSeedPromise = null;

async function ensurePartnersSectionOnce() {
  if (!partnersSeedPromise) {
    partnersSeedPromise = (async () => {
      const existing = await WebsitePageSection.find({ sectionType: 'partners', deletedAt: null })
        .sort({ createdAt: 1 })
        .select('_id')
        .lean();
      if (existing.length > 1) {
        const dupIds = existing.slice(1).map((d) => d._id);
        await WebsitePageSection.updateMany({ _id: { $in: dupIds } }, { $set: { deletedAt: new Date() } });
      } else if (existing.length === 0) {
        const anyDeleted = await WebsitePageSection.exists({ sectionType: 'partners' });
        if (!anyDeleted) {
          await WebsitePageSection.create({
            sectionType: 'partners',
            subtitle: { km: 'ដៃគូសហការ និងការទទួលស្គាល់', en: 'Accreditations & Partners' },
            title: { km: 'ដៃគូអប់រំ និងស្ថាប័នទទួលស្គាល់', en: 'Our Accreditations & STEM Partners' },
            items: [
              { titleEn: 'MoEYS Cambodia', titleKm: 'ក្រសួងអប់រំ យុវជន និងកីឡា', imageUrl: '', url: '' },
              { titleEn: 'Cambridge International', titleKm: 'Cambridge International', imageUrl: '', url: '' },
              { titleEn: 'STEAM Education', titleKm: 'ការអប់រំ STEAM', imageUrl: '', url: '' },
              { titleEn: 'ENJOY AI Robotics', titleKm: 'ENJOY AI Robotics', imageUrl: '', url: '' },
              { titleEn: 'STEM Cambodia', titleKm: 'STEM Cambodia', imageUrl: '', url: '' },
            ],
            order: 13,
            isVisible: true,
            status: 'published',
          });
        }
      }
    })().finally(() => {
      partnersSeedPromise = null;
    });
  }
  return partnersSeedPromise;
}

export async function getPublicHomepage(_req, res, next) {
  try {
    const cacheKey = 'public:homepage';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    await ensurePartnersSectionOnce();

    const nowFilter = isPublishedNowFilter();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const [sections, banners, latestNews, upcomingEvents, galleries] = await Promise.all([
      WebsitePageSection.find({ deletedAt: null, status: 'published', isVisible: true }).sort({ order: 1 }).lean(),
      WebsiteBanner.find({ deletedAt: null, status: 'published' }).sort({ order: 1 }).lean(),
      WebsiteContent.find({ ...nowFilter, approvalStatus: 'approved' })
        .populate('categoryId', 'name slug')
        .sort({ publishedAt: -1, createdAt: -1 })
        .limit(6)
        .lean(),
      WebsiteEvent.find({
        ...nowFilter,
        $and: [
          {
            $or: [
              { endDate: { $gte: startOfToday } },
              { endDate: null, startDate: { $gte: startOfToday } },
            ],
          },
        ],
      })
        .sort({ startDate: 1 })
        .limit(4)
        .lean(),
      WebsiteGallery.find({ deletedAt: null, status: 'published', type: 'photo' })
        .sort({ order: 1, createdAt: -1 })
        .limit(6)
        .lean(),
    ]);

    const payload = { sections, banners, latestNews, upcomingEvents, galleries };
    setCache(cacheKey, payload);
    return sendSuccess(res, payload);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicPages(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const templateKey = typeof req.query.template === 'string' ? req.query.template.trim() : 'all';
    const cacheKey = `public:pages:${page}:${limit}:${templateKey}`;
    const cached = getCache(cacheKey);
    if (cached) return sendPaginated(res, cached.items, cached.total, page, limit);

    const filter = { ...isPublishedNowFilter() };
    if (templateKey !== 'all') {
      filter.template = templateKey;
    }

    const [items, total] = await Promise.all([
      WebsitePage.find(filter)
        .select('title slug excerpt template featuredImage updatedAt')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WebsitePage.countDocuments(filter),
    ]);

    setCache(cacheKey, { items, total });
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicPageBySlug(req, res, next) {
  try {
    const slug = decodeURIComponent(String(req.params.slug || '')).toLowerCase().replace(/^\/+|\/+$/g, '');
    const cacheKey = `public:page:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const baseCandidates = [slug];
    if (slug.startsWith('programs-')) {
      const bare = slug.slice('programs-'.length);
      baseCandidates.push(`programs/${bare}`, bare);
    } else if (slug.startsWith('programs/')) {
      const bare = slug.slice('programs/'.length);
      baseCandidates.push(`programs-${bare}`, bare);
    } else {
      baseCandidates.push(`programs-${slug}`, `programs/${slug}`);
    }
    const candidates = Array.from(new Set([...baseCandidates, ...baseCandidates.map((s) => `/${s}`)]));

    const page = await WebsitePage.findOne({ slug: { $in: candidates }, ...isPublishedNowFilter() }).lean();
    if (!page) return sendError(res, 'Page not found', 404);

    setCache(cacheKey, page);
    return sendSuccess(res, page);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCategories(_req, res, next) {
  try {
    const cacheKey = 'public:categories';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const categories = await WebsiteCategory.find({ deletedAt: null, isActive: true })
      .sort({ order: 1 })
      .lean();
    setCache(cacheKey, categories);
    return sendSuccess(res, categories);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicContents(req, res, next) {
  try {
    const { page, limit, skip, search } = parsePagination(req.query);
    const typeKey = typeof req.query.type === 'string' ? req.query.type.trim() : 'all';
    const catKey = typeof req.query.category === 'string' ? req.query.category.trim() : 'all';
    const cacheKey = `public:contents:${page}:${limit}:${typeKey}:${catKey}:${search || ''}`;
    const cached = getCache(cacheKey);
    if (cached) return sendPaginated(res, cached.items, cached.total, page, limit);

    const filter = { ...isPublishedNowFilter(), approvalStatus: 'approved' };

    if (typeof req.query.type === 'string' && req.query.type.trim()) {
      filter.type = req.query.type.trim();
    }
    if (typeof req.query.category === 'string' && req.query.category.trim()) {
      const cat = await WebsiteCategory.findOne({ slug: req.query.category.trim(), isActive: true, deletedAt: null }).lean();
      if (cat) filter.categoryId = cat._id;
    }
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(escaped, 'i');
      filter.$and = [{ $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'excerpt.en': regex }] }];
    }

    const [items, total] = await Promise.all([
      WebsiteContent.find(filter)
        .select('-body -contentBlocks')
        .populate('categoryId', 'name slug')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WebsiteContent.countDocuments(filter),
    ]);

    setCache(cacheKey, { items, total });
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicContentBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const cacheKey = `public:content:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const item = await WebsiteContent.findOne({
      slug,
      ...isPublishedNowFilter(),
      approvalStatus: 'approved',
    })
      .populate('categoryId', 'name slug')
      .lean();

    if (!item) return sendError(res, 'Content not found', 404);
    setCache(cacheKey, item);
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEvents(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const timeframe = req.query.timeframe || 'all';
    const cacheKey = `public:events:${page}:${limit}:${timeframe}`;
    const cached = getCache(cacheKey);
    if (cached) return sendPaginated(res, cached.items, cached.total, page, limit);

    const filter = isPublishedNowFilter();
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    if (req.query.timeframe === 'upcoming') {
      filter.$and = [
        {
          $or: [
            { endDate: { $gte: startOfToday } },
            { endDate: null, startDate: { $gte: startOfToday } },
          ],
        },
      ];
    } else if (req.query.timeframe === 'past') {
      filter.$and = [
        {
          $or: [
            { endDate: { $lt: startOfToday } },
            { endDate: null, startDate: { $lt: startOfToday } },
          ],
        },
      ];
    }

    const sortDir = req.query.timeframe === 'past' ? -1 : 1;
    const [items, total] = await Promise.all([
      WebsiteEvent.find(filter).select('-body -contentBlocks').sort({ startDate: sortDir }).skip(skip).limit(limit).lean(),
      WebsiteEvent.countDocuments(filter),
    ]);
    setCache(cacheKey, { items, total });
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEventBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const cacheKey = `public:event:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const item = await WebsiteEvent.findOne({
      slug,
      ...isPublishedNowFilter(),
    }).lean();
    if (!item) return sendError(res, 'Event not found', 404);
    setCache(cacheKey, item);
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicGalleries(req, res, next) {
  try {
    const typeKey = req.query.type === 'photo' || req.query.type === 'video' ? req.query.type : 'all';
    const cacheKey = `public:galleries:${typeKey}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const filter = { deletedAt: null, status: 'published' };
    if (typeKey !== 'all') {
      filter.type = typeKey;
    }
    const galleries = await WebsiteGallery.find(filter).sort({ order: 1, createdAt: -1 }).lean();
    const ids = galleries.map((g) => g._id);
    const items = await WebsiteGalleryItem.find({ galleryId: { $in: ids }, deletedAt: null })
      .sort({ order: 1 })
      .lean();

    const byGallery = new Map();
    for (const item of items) {
      const key = String(item.galleryId);
      if (!byGallery.has(key)) byGallery.set(key, []);
      byGallery.get(key).push(item);
    }

    const result = galleries.map((g) => ({
      ...g,
      items: byGallery.get(String(g._id)) || [],
    }));
    setCache(cacheKey, result);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicDocuments(req, res, next) {
  try {
    const catKey = req.query.category || 'all';
    const cacheKey = `public:documents:${catKey}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const filter = { deletedAt: null, status: 'published' };
    if (req.query.category) filter.category = req.query.category;
    const docs = await WebsiteDocument.find(filter).sort({ createdAt: -1 }).lean();
    setCache(cacheKey, docs);
    return sendSuccess(res, docs);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicBranches(_req, res, next) {
  try {
    const branches = await SchoolBranch.find({ deletedAt: null, isActive: true })
      .select('code name phone email address cambodiaAddress googleMapUrl logoUrl isMain')
      .sort({ isMain: -1, code: 1 })
      .lean();
    return sendSuccess(res, branches);
  } catch (err) {
    return next(err);
  }
}

export async function verifyPublicCertificate(req, res, next) {
  try {
    const rawCode = String(req.query.code || '').trim().toUpperCase();
    if (!rawCode || rawCode.length < 3) {
      return sendError(res, 'Please enter a valid certificate or verify code', 400);
    }

    const cert = await Certificate.findOne({
      deletedAt: null,
      $or: [{ certificateCode: rawCode }, { verificationCode: rawCode }, { verifyCode: rawCode }],
    })
      .populate({ path: 'studentId', match: { deletedAt: null }, select: 'fullNameEn fullNameKm studentCode' })
      .populate({ path: 'branchId', match: { deletedAt: null }, select: 'name code' })
      .lean();

    if (!cert) {
      return sendError(res, 'Certificate not found', 404);
    }

    return sendSuccess(res, {
      certificateCode: cert.certificateCode,
      verifyCode: cert.verificationCode || cert.verifyCode || '',
      studentNameEn: cert.studentName?.en || cert.studentId?.fullNameEn || '—',
      studentNameKm: cert.studentName?.km || cert.studentId?.fullNameKm || '',
      courseTitle: cert.courseTitle?.en || cert.title?.en || '—',
      issueDate: cert.issueDate || '',
      status: cert.status || 'issued',
      branchName: cert.branchId?.name?.en || '',
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicGrades(_req, res, next) {
  try {
    const grades = await GradeLevel.find({ deletedAt: null, isActive: true })
      .select('code name stage order')
      .sort({ order: 1, code: 1 })
      .lean();
    return sendSuccess(res, grades);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicTeachers(req, res, next) {
  try {
    const deptKey = req.query.department || 'all';
    const cacheKey = `public:teachers:${deptKey}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const filter = { deletedAt: null, isActive: true, isPublicApproved: true };
    if (req.query.department) filter.department = req.query.department;

    // Strictly project only public-safe fields (never email, phone, salaryUsd)
    const teachers = await TeacherStaff.find(filter)
      .select('fullName position department bio qualifications photoUrl displayOrder')
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();
    setCache(cacheKey, teachers);
    return sendSuccess(res, teachers);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicSeo(req, res, next) {
  try {
    const routeKey = String(req.query.routeKey || 'home').toLowerCase();
    const cacheKey = `public:seo:${routeKey}`;
    const cached = getCache(cacheKey);
    if (cached !== undefined) return sendSuccess(res, cached);

    const seo = await WebsiteSeo.findOne({ routeKey, deletedAt: null }).lean();
    setCache(cacheKey, seo || null);
    return sendSuccess(res, seo || null);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicPopups(_req, res, next) {
  try {
    const cacheKey = 'public:popups';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const popups = await WebsitePopup.find({ isActive: true, deletedAt: null })
      .sort({ order: 1, createdAt: -1 })
      .lean();
    setCache(cacheKey, popups);
    return sendSuccess(res, popups);
  } catch (err) {
    return next(err);
  }
}

export const inquiryCreateSchema = z.object({
  formSlug: z.string().max(120).optional().default(''),
  type: z.enum(['contact', 'admission', 'custom']).default('contact'),
  values: z.record(z.any()).optional(),
  fullName: z.string().max(120).optional().default(''),
  email: z.string().email().optional().or(z.literal('')),
  phone: z.string().max(30).optional().default(''),
  subject: z.string().max(200).optional().default(''),
  message: z.string().max(3000).optional().default(''),
  studentName: z.string().max(120).optional().default(''),
  gradeApplying: z.string().max(80).optional().default(''),
});

export async function getPublicForms(req, res, next) {
  try {
    const cacheKey = 'public:forms';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    for (const [slug, tpl] of Object.entries(DEFAULT_FORM_TEMPLATES)) {
      const exists = await WebsiteForm.findOne({ slug, deletedAt: null }).lean();
      if (!exists) await WebsiteForm.create(tpl);
    }

    const forms = await WebsiteForm.find({ deletedAt: null, status: 'active' })
      .sort({ isSystem: -1, updatedAt: -1 })
      .lean();
    setCache(cacheKey, forms, 120);
    return sendSuccess(res, forms);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicFormBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || '').trim().toLowerCase();
    if (!slug) return sendError(res, 'Form slug is required', 400);

    const cacheKey = `public:form:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    let form = await WebsiteForm.findOne({ slug, deletedAt: null }).lean();
    if (!form && DEFAULT_FORM_TEMPLATES[slug]) {
      form = (await WebsiteForm.create(DEFAULT_FORM_TEMPLATES[slug])).toObject();
    }
    if (!form || form.status !== 'active') {
      return sendError(res, 'Form not found', 404);
    }

    setCache(cacheKey, form, 120);
    return sendSuccess(res, form);
  } catch (err) {
    return next(err);
  }
}

export async function getCambodiaAddresses(req, res, next) {
  try {
    const level = String(req.query.level || 'provinces').toLowerCase();
    const index = await getCambodiaAddressIndex();

    if (level === 'districts') {
      const code = String(req.query.provinceCode || '');
      return sendSuccess(res, index.districtsByProvince[code] || []);
    }
    if (level === 'communes') {
      const code = String(req.query.districtCode || '');
      return sendSuccess(res, index.communesByDistrict[code] || []);
    }
    if (level === 'villages') {
      const code = String(req.query.communeCode || '');
      return sendSuccess(res, index.villagesByCommune[code] || []);
    }
    return sendSuccess(res, index.provinces || []);
  } catch (err) {
    return next(err);
  }
}

export async function reverseGeocodePublic(req, res, next) {
  try {
    const result = await reverseGeocodeCambodia(req.query.lat, req.query.lng);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function submitPublicInquiry(req, res, next) {
  try {
    const body = req.body || {};
    const targetSlug = (body.formSlug || (body.type === 'admission' ? 'admission' : body.type === 'contact' ? 'contact' : '')).toLowerCase();
    let form = targetSlug ? await WebsiteForm.findOne({ slug: targetSlug, deletedAt: null, status: 'active' }).lean() : null;
    if (!form && targetSlug && DEFAULT_FORM_TEMPLATES[targetSlug]) {
      form = (await WebsiteForm.create(DEFAULT_FORM_TEMPLATES[targetSlug])).toObject();
    }

    if (form) {
      const rawValues = body.values && typeof body.values === 'object' ? body.values : body;
      const missingFields = [];
      const responses = [];

      for (const field of form.fields || []) {
        const val = rawValues[field.name] ?? rawValues[field.id] ?? '';
        const isEmpty = Array.isArray(val) ? val.length === 0 : String(val ?? '').trim() === '';
        if (field.required && isEmpty) {
          missingFields.push(field.label?.en || field.label?.km || field.name);
        }
        if (!isEmpty && field.type === 'email' && !isValidEmail(val)) {
          return sendError(res, `Invalid email address in "${field.label?.en || field.name}"`, 400);
        }
        if (!isEmpty && field.type === 'phone' && !isValidPhone(val)) {
          return sendError(res, `Invalid phone number in "${field.label?.en || field.name}"`, 400);
        }
        responses.push({
          fieldId: field.id,
          name: field.name,
          label: field.label,
          type: field.type,
          value: val,
        });
      }

      if (missingFields.length > 0) {
        return sendError(res, `Please fill in required fields: ${missingFields.join(', ')}`, 400);
      }

      const strVal = (v) => (Array.isArray(v) ? v.join(', ') : String(v ?? '').trim());
      const firstTextResp = responses.find((r) => !['email', 'phone'].includes(r.type) && strVal(r.value));
      const summaryMessage = responses
        .filter((r) => strVal(r.value))
        .map((r) => `${r.label?.en || r.name}: ${strVal(r.value)}`)
        .join(' | ');

      const payload = {
        type: form.inquiryType || 'custom',
        formSlug: form.slug,
        formTitle: form.title?.en || form.title?.km || form.slug,
        fullName: strVal(rawValues.fullName) || strVal(body.fullName) || strVal(firstTextResp?.value) || 'Website Visitor',
        email: strVal(rawValues.email) || strVal(body.email) || strVal(responses.find((r) => r.type === 'email')?.value),
        phone: strVal(rawValues.phone) || strVal(body.phone) || strVal(responses.find((r) => r.type === 'phone')?.value),
        subject: strVal(rawValues.subject) || strVal(body.subject),
        studentName: strVal(rawValues.studentName) || strVal(body.studentName),
        gradeApplying: strVal(rawValues.gradeApplying) || strVal(body.gradeApplying),
        message: strVal(rawValues.message) || strVal(body.message) || summaryMessage.slice(0, 2900),
        responses,
      };

      const created = await WebsiteInquiry.create(payload);
      return sendSuccess(
        res,
        { id: created._id, type: created.type, formSlug: created.formSlug, status: created.status },
        'Inquiry submitted successfully',
        201
      );
    }

    // Legacy fallback validation when no dynamic form matches
    if (String(body.fullName || '').trim().length < 2) {
      return sendError(res, 'Full name is required (min 2 chars)', 400);
    }
    if (!isValidPhone(body.phone || '')) {
      return sendError(res, 'Please enter a valid phone number (e.g. 012 345 678 or +855 23 888 999)', 400);
    }
    if (body.email && !isValidEmail(body.email)) {
      return sendError(res, 'Please enter a valid email address', 400);
    }
    if (String(body.message || '').trim().length < 5) {
      return sendError(res, 'Message is required (min 5 chars)', 400);
    }

    const created = await WebsiteInquiry.create(body);
    return sendSuccess(
      res,
      { id: created._id, type: created.type, status: created.status },
      'Inquiry submitted successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

function normalizePhoneDigits(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('855')) return `0${digits.slice(3)}`;
  return digits;
}

export const enrollmentCreateSchema = z.object({
  studentNameEn: z.string().trim().min(2, 'Student English name is required').max(120),
  studentNameKm: z.string().trim().max(120).optional().default(''),
  gender: z.enum(['male', 'female', 'other']).optional().default('female'),
  dateOfBirth: z.string().trim().min(4, 'Date of birth is required').max(30),
  nationality: z.string().trim().max(80).optional().default('Cambodian'),
  previousSchool: z.string().trim().max(160).optional().default(''),
  programSlug: z.string().trim().max(120).optional().default(''),
  programTitle: z.string().trim().max(160).optional().default(''),
  gradeApplying: z.string().trim().min(1, 'Program or grade level is required').max(80),
  studyShift: z.enum(['morning', 'afternoon', 'full_day', 'weekend']).optional().default('full_day'),
  branchId: z.string().trim().max(64).optional().default(''),
  branchName: z.string().trim().max(160).optional().default(''),
  guardianName: z.string().trim().min(2, 'Parent / Guardian name is required').max(120),
  guardianRelationship: z.enum(['mother', 'father', 'guardian']).optional().default('guardian'),
  phone: z.string().trim().min(6).max(30),
  email: z.string().trim().email().optional().or(z.literal('')),
  cambodiaAddress: z.any().optional(),
  notes: z.string().trim().max(1500).optional().default(''),
});

export async function submitPublicEnrollment(req, res, next) {
  try {
    const data = req.body || {};
    if (!isValidPhone(data.phone)) {
      return sendError(res, 'Please enter a valid Cambodian phone number (e.g. 012 345 678)', 400);
    }
    if (data.email && !isValidEmail(data.email)) {
      return sendError(res, 'Please enter a valid email address', 400);
    }

    const dob = new Date(data.dateOfBirth);
    if (Number.isNaN(dob.getTime())) {
      return sendError(res, 'Please provide a valid date of birth', 400);
    }

    const year = new Date().getFullYear();
    const randomPart = String(Math.floor(10000 + Math.random() * 90000));
    const applicationCode = `APP-${year}-${randomPart}`;

    const created = await WebsiteInquiry.create({
      type: 'admission',
      formSlug: 'online-enrollment',
      formTitle: 'Online Student Enrollment',
      applicationCode,
      reviewStatus: 'submitted',
      fullName: data.guardianName,
      email: data.email || '',
      phone: data.phone,
      subject: `Enrollment: ${data.studentNameEn} (${data.programTitle || data.gradeApplying})`,
      studentName: data.studentNameEn,
      gradeApplying: data.gradeApplying,
      message: data.notes || `Online enrollment application for ${data.studentNameEn}`,
      enrollmentDetails: {
        studentNameEn: data.studentNameEn,
        studentNameKm: data.studentNameKm || '',
        gender: data.gender,
        dateOfBirth: data.dateOfBirth,
        nationality: data.nationality || 'Cambodian',
        previousSchool: data.previousSchool || '',
        programSlug: data.programSlug || '',
        programTitle: data.programTitle || data.gradeApplying,
        studyShift: data.studyShift || 'full_day',
        branchId: data.branchId || '',
        branchName: data.branchName || '',
        guardianRelationship: data.guardianRelationship || 'guardian',
        cambodiaAddress: data.cambodiaAddress || null,
      },
      responses: [
        { name: 'studentNameEn', label: { en: 'Student Name (EN)', km: 'ឈ្មោះសិស្ស (EN)' }, type: 'text', value: data.studentNameEn },
        { name: 'studentNameKm', label: { en: 'Student Name (KM)', km: 'ឈ្មោះសិស្ស (ខ្មែរ)' }, type: 'text', value: data.studentNameKm || '' },
        { name: 'dateOfBirth', label: { en: 'Date of Birth', km: 'ថ្ងៃខែឆ្នាំកំណើត' }, type: 'date', value: data.dateOfBirth },
        { name: 'gender', label: { en: 'Gender', km: 'ភេទ' }, type: 'select', value: data.gender },
        { name: 'programTitle', label: { en: 'Program / Grade', km: 'កម្មវិធី / កម្រិតថ្នាក់' }, type: 'text', value: data.programTitle || data.gradeApplying },
        { name: 'studyShift', label: { en: 'Study Shift', km: 'វេនសិក្សា' }, type: 'select', value: data.studyShift },
        ...(data.branchName ? [{ name: 'branchName', label: { en: 'Campus / Branch', km: 'សាខាសាលា' }, type: 'text', value: data.branchName }] : []),
        { name: 'guardianName', label: { en: 'Parent / Guardian', km: 'អាណាព្យាបាល' }, type: 'text', value: data.guardianName },
        { name: 'phone', label: { en: 'Phone', km: 'លេខទូរស័ព្ទ' }, type: 'phone', value: data.phone },
      ],
    });

    return sendSuccess(
      res,
      {
        id: created._id,
        applicationCode: created.applicationCode,
        reviewStatus: created.reviewStatus,
        status: created.status,
        studentName: created.studentName,
        programTitle: created.enrollmentDetails?.programTitle || created.gradeApplying,
        createdAt: created.createdAt,
      },
      'Enrollment application submitted successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEnrollmentStatus(req, res, next) {
  try {
    const code = String(req.query.code || '').trim().toUpperCase();
    const phone = String(req.query.phone || '').trim();
    if (!code || !phone) {
      return sendError(res, 'Application code and phone number are required', 400);
    }

    const inquiry = await WebsiteInquiry.findOne({
      applicationCode: code,
      type: 'admission',
      deletedAt: null,
    }).lean();

    if (!inquiry) {
      return sendError(res, 'No matching application found for that code and phone number', 404);
    }

    const inputDigits = normalizePhoneDigits(phone);
    const storedDigits = normalizePhoneDigits(inquiry.phone);
    if (!inputDigits || inputDigits !== storedDigits) {
      return sendError(res, 'No matching application found for that code and phone number', 404);
    }

    return sendSuccess(res, {
      applicationCode: inquiry.applicationCode,
      reviewStatus: inquiry.reviewStatus || 'submitted',
      interviewDate: inquiry.interviewDate || null,
      studentName: inquiry.studentName || '',
      programTitle: inquiry.enrollmentDetails?.programTitle || inquiry.gradeApplying || '',
      gradeApplying: inquiry.gradeApplying || '',
      studyShift: inquiry.enrollmentDetails?.studyShift || 'full_day',
      convertedStudentCode: inquiry.convertedStudentCode || '',
      submittedAt: inquiry.createdAt,
      updatedAt: inquiry.updatedAt,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getPublicSearch(req, res, next) {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) {
      return sendSuccess(res, { query: q, pages: [], contents: [], events: [], documents: [] });
    }

    const cacheKey = `public:search:${q.toLowerCase()}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(escaped, 'i');
    const pubFilter = isPublishedNowFilter();

    const [pages, contents, events, documents] = await Promise.all([
      WebsitePage.find({
        ...pubFilter,
        $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'excerpt.en': regex }, { 'excerpt.km': regex }],
      })
        .select('title slug excerpt template featuredImage')
        .limit(8)
        .lean(),
      WebsiteContent.find({
        ...pubFilter,
        approvalStatus: 'approved',
        $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'excerpt.en': regex }, { 'excerpt.km': regex }],
      })
        .select('title slug excerpt type featuredImage publishedAt')
        .limit(8)
        .lean(),
      WebsiteEvent.find({
        ...pubFilter,
        $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'description.en': regex }, { 'location.en': regex }],
      })
        .select('title slug description startDate location coverImage')
        .limit(6)
        .lean(),
      WebsiteDocument.find({
        deletedAt: null,
        status: 'published',
        $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'description.en': regex }, { category: regex }],
      })
        .select('title description fileUrl fileName category')
        .limit(6)
        .lean(),
    ]);

    const result = { query: q, pages, contents, events, documents };
    setCache(cacheKey, result, 60);
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export const careerApplicationCreateSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required'),
  email: z.string().trim().email('Please enter a valid email address'),
  phone: z.string().trim().refine(isValidPhone, 'Please enter a valid phone number'),
  specialization: z.string().trim().optional().default(''),
  yearsOfExperience: z.coerce.number().min(0).max(60).optional().default(0),
  skills: z.array(z.string().trim()).optional().default([]),
  portfolioUrl: z.string().trim().optional().default(''),
  resumeUrl: z.string().trim().optional().default(''),
  attachments: z
    .array(
      z.object({
        name: z.string().trim().optional().default(''),
        url: z.string().trim().min(1),
      })
    )
    .optional()
    .default([]),
  coverLetter: z.string().trim().max(4000).optional().default(''),
});

export async function getPublicCareers(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const department = req.query.department ? String(req.query.department) : '';
    const employmentType = req.query.employmentType ? String(req.query.employmentType) : '';
    const q = req.query.q ? String(req.query.q).trim() : '';

    const cacheKey = `public:careers:${page}:${limit}:${department}:${employmentType}:${q}`;
    const cached = getCache(cacheKey);
    if (cached) return sendPaginated(res, cached.items, cached.meta.total, cached.meta.page, cached.meta.limit);

    const filter = { deletedAt: null, status: 'published' };
    if (department) filter.department = department;
    if (employmentType) filter.employmentType = employmentType;
    if (q) {
      const safe = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const regex = new RegExp(safe, 'i');
      filter.$or = [
        { 'title.en': regex },
        { 'title.km': regex },
        { 'summary.en': regex },
        { 'summary.km': regex },
        { techStack: regex },
      ];
    }

    const [items, total] = await Promise.all([
      CareerJob.find(filter)
        .select('-createdBy -updatedBy -deletedAt')
        .sort({ isFeatured: -1, publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      CareerJob.countDocuments(filter),
    ]);

    const meta = { page, limit, total };
    setCache(cacheKey, { items, meta }, 60);
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCareerBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const cacheKey = `public:career:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const job = await CareerJob.findOne({ slug, deletedAt: null, status: 'published' })
      .select('-createdBy -updatedBy -deletedAt')
      .lean();
    if (!job) return sendError(res, 'Job posting not found', 404);

    setCache(cacheKey, job, 60);
    return sendSuccess(res, job);
  } catch (err) {
    return next(err);
  }
}

export async function uploadPublicCareerCv(req, res, next) {
  try {
    if (!req.file) return sendError(res, 'CV/Resume file is required', 400);
    const allowedCvMimes = new Set(['application/pdf', 'image/jpeg', 'image/png']);
    if (!allowedCvMimes.has(req.file.mimetype)) {
      return sendError(res, 'CV must be a PDF, JPG, or PNG file', 400);
    }
    if (req.file.size > 5 * 1024 * 1024) {
      return sendError(res, 'CV file size must be 5 MB or less', 400);
    }

    let url = `/uploads/${req.file.filename}`;
    if (isCloudinaryConfigured() && req.file.mimetype !== 'application/pdf') {
      try {
        const uploaded = await uploadToCloudinary(req.file.buffer, {
          mimeType: req.file.mimetype,
          folder: 'careers_cv',
          originalName: req.file.originalname,
        });
        url = uploaded.url;
      } catch (cloudErr) {
        console.warn('Cloudinary CV upload fallback to MongoDB StoredFile:', cloudErr.message);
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

    return sendSuccess(res, { url, originalName: req.file.originalname }, 'CV uploaded', 201);
  } catch (err) {
    return next(err);
  }
}

export async function submitPublicCareerApplication(req, res, next) {
  try {
    const slug = String(req.params.slug || '').toLowerCase();
    const job = await CareerJob.findOne({ slug, deletedAt: null, status: 'published' }).lean();
    if (!job) return sendError(res, 'Job posting is not available', 404);

    if (job.deadline && new Date(job.deadline) < new Date()) {
      return sendError(res, 'Application deadline for this position has passed', 400);
    }

    const applicationCode = `JOB-${new Date().getFullYear()}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const appDoc = await CareerApplication.create({
      jobId: job._id,
      jobTitle: job.title?.en || job.title?.km || slug,
      applicationCode,
      fullName: req.body.fullName,
      email: req.body.email,
      phone: req.body.phone,
      specialization: req.body.specialization || '',
      yearsOfExperience: Number(req.body.yearsOfExperience || 0),
      skills: (req.body.skills || []).map((s) => s.trim()).filter(Boolean),
      portfolioUrl: req.body.portfolioUrl || '',
      resumeUrl: req.body.resumeUrl || req.body.attachments?.[0]?.url || '',
      attachments: req.body.attachments || [],
      coverLetter: req.body.coverLetter || '',
      status: 'submitted',
    });

    return sendSuccess(
      res,
      {
        applicationCode: appDoc.applicationCode,
        status: appDoc.status,
        jobTitle: appDoc.jobTitle,
        createdAt: appDoc.createdAt,
      },
      'Application submitted successfully',
      201
    );
  } catch (err) {
    return next(err);
  }
}

export async function proxyCloudinaryPdf(req, res, next) {
  try {
    const rawUrl = String(req.query.url || '').trim();
    const rawName = String(req.query.name || 'document.pdf').replace(/[^a-zA-Z0-9._ -]/g, '_');
    if (!rawUrl) return sendError(res, 'PDF url is required', 400);

    const file = await fetchSignedCloudinaryPdf(rawUrl);
    if (!file) return sendError(res, 'Unable to load PDF file', 404);

    const disposition = req.query.download === '1' ? 'attachment' : 'inline';
    res.removeHeader('X-Frame-Options');
    res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors *");
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `${disposition}; filename="${rawName}"`);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.setHeader('Content-Length', file.buffer.length);
    return res.send(file.buffer);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicCareerApplicationStatus(req, res, next) {
  try {
    const code = String(req.query.code || '').trim().toUpperCase();
    const contact = String(req.query.contact || req.query.phone || req.query.email || '').trim().toLowerCase();
    if (!code || !contact) {
      return sendError(res, 'Application code and email or phone are required', 400);
    }

    const appDoc = await CareerApplication.findOne({ applicationCode: code, deletedAt: null })
      .populate('jobId', 'title slug department')
      .lean();
    if (!appDoc) return sendError(res, 'Application not found', 404);

    const normalizePhone = (v) => String(v || '').replace(/\D/g, '');
    const emailMatches = appDoc.email?.toLowerCase() === contact;
    const phoneMatches = normalizePhone(appDoc.phone) && normalizePhone(appDoc.phone) === normalizePhone(contact);
    if (!emailMatches && !phoneMatches) {
      return sendError(res, 'Application not found', 404);
    }

    return sendSuccess(res, {
      applicationCode: appDoc.applicationCode,
      fullName: appDoc.fullName,
      jobTitle: appDoc.jobId?.title?.en || appDoc.jobTitle,
      status: appDoc.status,
      interviewDate: appDoc.interviewDate,
      createdAt: appDoc.createdAt,
    });
  } catch (err) {
    return next(err);
  }
}

function normalizeCambodiaPhoneDigits(phone = '') {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.startsWith('855') && digits.length >= 11) {
    return `0${digits.slice(3)}`;
  }
  return digits;
}

export const portalLookupSchema = z.object({
  studentCode: z.string().trim().min(3, 'Student ID is required').max(40),
  guardianPhone: z.string().trim().min(6, 'Guardian phone is required').max(30),
});

export const portalLeaveRequestSchema = z.object({
  studentCode: z.string().trim().min(3, 'Student ID is required').max(40),
  guardianPhone: z.string().trim().min(6, 'Guardian phone is required').max(30),
  leaveType: z.enum(['sick', 'personal', 'family', 'official', 'other']).default('sick'),
  startDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD'),
  endDate: z.string().trim().regex(/^\d{4}-\d{2}-\d{2}$/, 'End date must be YYYY-MM-DD'),
  reason: z.string().trim().min(3, 'Please enter a reason').max(500),
});

async function findVerifiedPortalStudent(studentCode, guardianPhone) {
  const code = String(studentCode || '').trim().toUpperCase();
  const phoneNorm = normalizeCambodiaPhoneDigits(guardianPhone);
  if (!code || !phoneNorm) return null;

  const student = await Student.findOne({
    studentCode: new RegExp(`^${code.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i'),
    deletedAt: null,
  })
    .populate('branchId', 'code name phone address')
    .populate('academicYearId', 'code name isCurrent')
    .populate('gradeId', 'code name stage')
    .populate('shiftId', 'code name startTime endTime')
    .populate('classroomId', 'code name roomNumber building')
    .populate('subjectIds', 'code name totalSessions')
    .lean();

  if (!student) return null;
  const storedPhone = normalizeCambodiaPhoneDigits(student.guardianPhone);
  if (!storedPhone || storedPhone !== phoneNorm) return null;
  return student;
}

export async function lookupParentPortal(req, res, next) {
  try {
    const { studentCode, guardianPhone } = req.body;
    const student = await findVerifiedPortalStudent(studentCode, guardianPhone);
    if (!student) {
      return sendError(res, 'No matching student found. Please check Student ID and Guardian Phone.', 404);
    }

    const timetableFilter = { deletedAt: null };
    if (student.classroomId?._id) {
      timetableFilter.classroomId = student.classroomId._id;
    } else if (student.gradeId?._id) {
      timetableFilter.gradeId = student.gradeId._id;
    }
    if (student.shiftId?._id) timetableFilter.shiftId = student.shiftId._id;

    const [attendanceRecords, allAttendanceStatuses, scores, timetable, invoices, certificates, leaves] =
      await Promise.all([
        StudentAttendance.find({ studentId: student._id, deletedAt: null })
          .populate('subjectId', 'code name')
          .sort({ date: -1, createdAt: -1 })
          .limit(30)
          .lean(),
        StudentAttendance.find({ studentId: student._id, deletedAt: null }).select('status').lean(),
        StudentScore.find({ studentId: student._id, deletedAt: null })
          .populate('subjectId', 'code name')
          .populate('academicYearId', 'code name')
          .sort({ createdAt: -1 })
          .limit(50)
          .lean(),
        student.classroomId?._id || student.gradeId?._id
          ? ClassTimetableSlot.find(timetableFilter)
              .populate('subjectId', 'code name')
              .populate('teacherId', 'fullName')
              .populate('classroomId', 'name roomNumber')
              .sort({ startTime: 1 })
              .lean()
          : Promise.resolve([]),
        TuitionInvoice.find({ studentId: student._id, deletedAt: null })
          .sort({ dueDate: -1, createdAt: -1 })
          .limit(30)
          .lean(),
        Certificate.find({ studentId: student._id, status: 'issued', deletedAt: null })
          .populate('subjectId', 'code name')
          .populate('gradeId', 'code name')
          .sort({ issueDate: -1, createdAt: -1 })
          .limit(20)
          .lean(),
        LeaveRequest.find({ personType: 'student', studentId: student._id, deletedAt: null })
          .sort({ createdAt: -1 })
          .limit(20)
          .lean(),
      ]);

    const attSummary = { total: allAttendanceStatuses.length, present: 0, late: 0, absent: 0, excused: 0 };
    for (const a of allAttendanceStatuses) {
      if (attSummary[a.status] !== undefined) attSummary[a.status] += 1;
    }
    attSummary.rate =
      attSummary.total > 0 ? Math.round(((attSummary.present + attSummary.late) / attSummary.total) * 100) : 100;

    return sendSuccess(res, {
      student: {
        _id: student._id,
        studentCode: student.studentCode,
        fullNameEn: student.fullNameEn,
        fullNameKm: student.fullNameKm,
        gender: student.gender,
        photoUrl: student.photoUrl,
        gradeLabel: student.gradeId?.name?.en || student.gradeLevel || '',
        classroomLabel: student.classroomId?.name?.en || student.classroom || '',
        shiftLabel: student.shiftId?.name?.en || student.studyShift || '',
        academicYear: student.academicYearId?.code || student.academicYear || '',
        branchName: student.branchId?.name || null,
        guardianName: student.guardianName,
        tuitionStatus: student.tuitionStatus,
        enrollmentStatus: student.enrollmentStatus || 'active',
        subjects: (student.subjectIds || []).map((s) => ({ code: s.code, name: s.name })),
      },
      attendance: {
        summary: attSummary,
        records: attendanceRecords.map((r) => ({
          _id: r._id,
          date: r.date,
          status: r.status,
          checkInTime: r.checkInTime || '',
          subject: r.subjectId?.name || null,
          note: r.note || '',
        })),
      },
      scores: scores.map((s) => ({
        _id: s._id,
        term: s.term,
        score: s.score,
        maxScore: s.maxScore || 100,
        letterGrade: s.letterGrade || '',
        subject: s.subjectId?.name || null,
        academicYear: s.academicYearId?.code || '',
        remarks: s.remarks || '',
      })),
      timetable: timetable.map((slot) => ({
        _id: slot._id,
        dayOfWeek: slot.dayOfWeek,
        startTime: slot.startTime,
        endTime: slot.endTime,
        subject: slot.subjectId?.name || null,
        teacher: slot.teacherId?.fullName || null,
        room: slot.classroomId?.name?.en || slot.classroomId?.roomNumber || '',
      })),
      invoices: invoices.map((inv) => ({
        _id: inv._id,
        invoiceCode: inv.invoiceCode,
        billingMonth: inv.billingMonth || '',
        dueDate: inv.dueDate || '',
        totalUsd: Number(inv.totalUsd ?? inv.totalAmountUsd ?? 0),
        paidUsd: Number(inv.paidUsd ?? inv.paidAmountUsd ?? 0),
        balanceUsd: Number(inv.balanceUsd ?? Math.max(0, (inv.totalUsd || 0) - (inv.paidUsd || 0))),
        status: inv.status,
      })),
      certificates: certificates.map((c) => ({
        _id: c._id,
        certificateCode: c.certificateCode,
        verificationCode: c.verificationCode,
        type: c.type,
        title: c.title,
        issueDate: c.issueDate,
        subject: c.subjectId?.name || null,
        grade: c.gradeId?.name || null,
      })),
      leaves: leaves.map((lv) => ({
        _id: lv._id,
        leaveType: lv.leaveType,
        startDate: lv.startDate,
        endDate: lv.endDate,
        daysCount: lv.daysCount,
        reason: lv.reason,
        status: lv.status,
        reviewNote: lv.reviewNote || '',
        createdAt: lv.createdAt,
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function submitParentPortalLeaveRequest(req, res, next) {
  try {
    const { studentCode, guardianPhone, leaveType, startDate, endDate, reason } = req.body;
    const student = await findVerifiedPortalStudent(studentCode, guardianPhone);
    if (!student) {
      return sendError(res, 'Student verification failed. Please check Student ID and Guardian Phone.', 404);
    }

    const start = new Date(`${startDate}T00:00:00Z`);
    const end = new Date(`${endDate}T00:00:00Z`);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end < start) {
      return sendError(res, 'End date must be on or after start date', 400);
    }
    const daysCount = Math.max(1, Math.round((end - start) / 86400000) + 1);

    const leaveDoc = await LeaveRequest.create({
      personType: 'student',
      studentId: student._id,
      branchId: student.branchId?._id || null,
      leaveType,
      startDate,
      endDate,
      daysCount,
      reason,
      status: 'pending',
    });

    return sendSuccess(
      res,
      {
        _id: leaveDoc._id,
        leaveType: leaveDoc.leaveType,
        startDate: leaveDoc.startDate,
        endDate: leaveDoc.endDate,
        daysCount: leaveDoc.daysCount,
        reason: leaveDoc.reason,
        status: leaveDoc.status,
        createdAt: leaveDoc.createdAt,
      },
      'Leave request submitted for school approval',
      201
    );
  } catch (err) {
    return next(err);
  }
}
