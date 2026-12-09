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
  TeacherStaff,
} from '../models/index.js';
import { DEFAULT_FORM_TEMPLATES } from '../models/WebsiteForm.js';
import { getCache, setCache } from '../config/cache.js';
import { sendSuccess, sendPaginated, sendError } from '../utils/apiResponse.js';
import { parsePagination } from '../utils/pagination.js';
import { isValidEmail, isValidPhone } from '../utils/validators.js';
import { getCambodiaAddressIndex, reverseGeocodeCambodia } from '../utils/cambodiaAddress.js';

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
      resolvedUrl = `/${item.targetPageId.slug}`;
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
    if (location === 'header' || location === 'footer') {
      filter.location = location;
    }

    const items = await WebsiteMenu.find(filter)
      .populate('targetPageId', 'slug title')
      .populate('targetCategoryId', 'slug name')
      .sort({ order: 1 })
      .lean();

    const tree = buildMenuTree(items);
    setCache(cacheKey, tree);
    return sendSuccess(res, tree);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicHomepage(_req, res, next) {
  try {
    const cacheKey = 'public:homepage';
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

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

export async function getPublicPageBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const cacheKey = `public:page:${slug}`;
    const cached = getCache(cacheKey);
    if (cached) return sendSuccess(res, cached);

    const page = await WebsitePage.findOne({ slug, ...isPublishedNowFilter() }).lean();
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
    const filter = { ...isPublishedNowFilter(), approvalStatus: 'approved' };

    if (req.query.type) filter.type = req.query.type;
    if (req.query.category) {
      const cat = await WebsiteCategory.findOne({ slug: req.query.category, isActive: true, deletedAt: null }).lean();
      if (cat) filter.categoryId = cat._id;
    }
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$and = [{ $or: [{ 'title.en': regex }, { 'title.km': regex }, { 'excerpt.en': regex }] }];
    }

    const [items, total] = await Promise.all([
      WebsiteContent.find(filter)
        .populate('categoryId', 'name slug')
        .sort({ publishedAt: -1, createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      WebsiteContent.countDocuments(filter),
    ]);

    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicContentBySlug(req, res, next) {
  try {
    const slug = String(req.params.slug).toLowerCase();
    const item = await WebsiteContent.findOne({
      slug,
      ...isPublishedNowFilter(),
      approvalStatus: 'approved',
    })
      .populate('categoryId', 'name slug')
      .lean();

    if (!item) return sendError(res, 'Content not found', 404);
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEvents(req, res, next) {
  try {
    const { page, limit, skip } = parsePagination(req.query);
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
      WebsiteEvent.find(filter).sort({ startDate: sortDir }).skip(skip).limit(limit).lean(),
      WebsiteEvent.countDocuments(filter),
    ]);
    return sendPaginated(res, items, total, page, limit);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicEventBySlug(req, res, next) {
  try {
    const item = await WebsiteEvent.findOne({
      slug: String(req.params.slug).toLowerCase(),
      ...isPublishedNowFilter(),
    }).lean();
    if (!item) return sendError(res, 'Event not found', 404);
    return sendSuccess(res, item);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicGalleries(req, res, next) {
  try {
    const filter = { deletedAt: null, status: 'published' };
    if (req.query.type === 'photo' || req.query.type === 'video') {
      filter.type = req.query.type;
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
    return sendSuccess(res, result);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicDocuments(req, res, next) {
  try {
    const filter = { deletedAt: null, status: 'published' };
    if (req.query.category) filter.category = req.query.category;
    const docs = await WebsiteDocument.find(filter).sort({ createdAt: -1 }).lean();
    return sendSuccess(res, docs);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicTeachers(req, res, next) {
  try {
    const filter = { deletedAt: null, isActive: true, isPublicApproved: true };
    if (req.query.department) filter.department = req.query.department;

    // Strictly project only public-safe fields (never email, phone, salaryUsd)
    const teachers = await TeacherStaff.find(filter)
      .select('fullName position department bio qualifications photoUrl displayOrder')
      .sort({ displayOrder: 1, createdAt: 1 })
      .lean();
    return sendSuccess(res, teachers);
  } catch (err) {
    return next(err);
  }
}

export async function getPublicSeo(req, res, next) {
  try {
    const routeKey = String(req.query.routeKey || 'home').toLowerCase();
    const seo = await WebsiteSeo.findOne({ routeKey, deletedAt: null }).lean();
    return sendSuccess(res, seo || null);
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
