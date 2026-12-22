import { z } from 'zod';
import { AdminTheme } from '../models/index.js';
import { sendSuccess, sendError } from '../utils/apiResponse.js';
import { makeSlug } from '../utils/pagination.js';
import { escapeRegex } from '../utils/validators.js';
import { logAudit } from '../middlewares/audit.js';

const DEFAULT_ADMIN_THEMES = [
  {
    name: 'Default Blue',
    slug: 'default-blue',
    description: 'Clean enterprise slate with high-contrast royal blue actions.',
    primaryColor: '#2563EB',
    accentColor: '#3B82F6',
    mode: 'light',
    cornerRadius: '8px',
    fontFamily: 'Plus Jakarta Sans',
    contrastPreset: 'aa',
    borderOpacity: 100,
    isDefault: true,
    isActive: true,
    isApplied: true,
  },
  {
    name: 'Emerald Growth',
    slug: 'emerald-growth',
    description: 'Crisp forest emerald primary palette for school operations.',
    primaryColor: '#059669',
    accentColor: '#10B981',
    mode: 'light',
    cornerRadius: '8px',
    fontFamily: 'Plus Jakarta Sans',
    contrastPreset: 'aa',
    borderOpacity: 100,
    isDefault: false,
    isActive: true,
    isApplied: false,
  },
  {
    name: 'Royal Violet',
    slug: 'royal-violet',
    description: 'Modern deep violet primary with softer 12px border radius.',
    primaryColor: '#7C3AED',
    accentColor: '#8B5CF6',
    mode: 'light',
    cornerRadius: '12px',
    fontFamily: 'Inter',
    contrastPreset: 'aa',
    borderOpacity: 100,
    isDefault: false,
    isActive: true,
    isApplied: false,
  },
  {
    name: 'Warm Amber',
    slug: 'warm-amber',
    description: 'Warm amber palette with compact 4px corners.',
    primaryColor: '#B45309',
    accentColor: '#D97706',
    mode: 'light',
    cornerRadius: '4px',
    fontFamily: 'Plus Jakarta Sans',
    contrastPreset: 'aa',
    borderOpacity: 100,
    isDefault: false,
    isActive: true,
    isApplied: false,
  },
];

let seedPromise = null;

async function ensureDefaultAdminThemes() {
  if (!seedPromise) {
    seedPromise = (async () => {
      const count = await AdminTheme.countDocuments();
      if (count === 0) {
        await AdminTheme.insertMany(DEFAULT_ADMIN_THEMES);
      }
    })().finally(() => {
      seedPromise = null;
    });
  }
  return seedPromise;
}

const hexRegex = /^#([0-9A-Fa-f]{6})$/;

export const adminThemeSchema = z.object({
  name: z.string().trim().min(2, 'Theme name is required').max(80),
  slug: z.string().trim().max(80).optional(),
  description: z.string().trim().max(300).optional().default(''),
  primaryColor: z.string().trim().regex(hexRegex, 'Primary color must be a 6-digit hex (e.g. #2563EB)'),
  accentColor: z.string().trim().regex(hexRegex, 'Accent color must be a 6-digit hex (e.g. #3B82F6)'),
  mode: z.enum(['light', 'dark']).optional().default('light'),
  cornerRadius: z.enum(['4px', '8px', '12px', '16px']).optional().default('8px'),
  fontFamily: z
    .enum(['Plus Jakarta Sans', 'Inter', 'System UI', 'Noto Sans Khmer'])
    .optional()
    .default('Plus Jakarta Sans'),
  contrastPreset: z.enum(['aa', 'aaa']).optional().default('aa'),
  borderOpacity: z.number().min(20).max(100).optional().default(100),
  isDefault: z.boolean().optional().default(false),
  isActive: z.boolean().optional().default(true),
});

export async function getActiveAdminTheme(_req, res, next) {
  try {
    await ensureDefaultAdminThemes();
    const theme =
      (await AdminTheme.findOne({ deletedAt: null, isActive: true, isApplied: true }).lean()) ||
      (await AdminTheme.findOne({ deletedAt: null, isActive: true, isDefault: true }).lean()) ||
      (await AdminTheme.findOne({ deletedAt: null, isActive: true }).sort({ createdAt: 1 }).lean()) ||
      DEFAULT_ADMIN_THEMES[0];
    return sendSuccess(res, theme);
  } catch (err) {
    return next(err);
  }
}

export async function listAdminThemes(req, res, next) {
  try {
    await ensureDefaultAdminThemes();
    const filter = { deletedAt: null };
    if (req.query.mode === 'light' || req.query.mode === 'dark') {
      filter.mode = req.query.mode;
    }
    if (req.query.status === 'active') filter.isActive = true;
    if (req.query.status === 'disabled') filter.isActive = false;
    if (typeof req.query.search === 'string' && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), 'i');
      filter.$or = [{ name: regex }, { slug: regex }, { description: regex }];
    }

    const items = await AdminTheme.find(filter).sort({ isApplied: -1, isDefault: -1, createdAt: 1 }).lean();
    return sendSuccess(res, items);
  } catch (err) {
    return next(err);
  }
}

export async function createAdminTheme(req, res, next) {
  try {
    await ensureDefaultAdminThemes();
    const data = req.body;
    let slug = makeSlug(data.slug || data.name);
    const exists = await AdminTheme.findOne({ slug, deletedAt: null }).lean();
    if (exists) {
      slug = `${slug}-${String(Date.now()).slice(-4)}`;
    }

    if (data.isDefault) {
      await AdminTheme.updateMany({ deletedAt: null }, { $set: { isDefault: false } });
    }

    const created = await AdminTheme.create({
      ...data,
      slug,
      createdBy: req.user?.id || null,
    });
    await logAudit(req, 'CREATE', 'admin_theme', created._id, { name: created.name });
    return sendSuccess(res, created, 'Admin theme created', 201);
  } catch (err) {
    return next(err);
  }
}

export async function updateAdminTheme(req, res, next) {
  try {
    const theme = await AdminTheme.findOne({ _id: req.params.id, deletedAt: null });
    if (!theme) return sendError(res, 'Theme not found', 404);

    const data = req.body;
    if (data.slug && makeSlug(data.slug) !== theme.slug) {
      const nextSlug = makeSlug(data.slug);
      const conflict = await AdminTheme.findOne({ slug: nextSlug, _id: { $ne: theme._id }, deletedAt: null }).lean();
      if (conflict) return sendError(res, 'Theme slug already in use', 400);
      theme.slug = nextSlug;
    }

    if (data.isDefault) {
      await AdminTheme.updateMany({ _id: { $ne: theme._id }, deletedAt: null }, { $set: { isDefault: false } });
    }

    theme.name = data.name;
    theme.description = data.description ?? '';
    theme.primaryColor = data.primaryColor;
    theme.accentColor = data.accentColor;
    theme.mode = data.mode;
    theme.cornerRadius = data.cornerRadius;
    theme.fontFamily = data.fontFamily;
    theme.contrastPreset = data.contrastPreset;
    theme.borderOpacity = data.borderOpacity;
    theme.isDefault = Boolean(data.isDefault);
    theme.isActive = Boolean(data.isActive);
    theme.updatedBy = req.user?.id || null;
    await theme.save();

    await logAudit(req, 'UPDATE', 'admin_theme', theme._id, { name: theme.name });
    return sendSuccess(res, theme, 'Admin theme updated');
  } catch (err) {
    return next(err);
  }
}

export async function applyAdminTheme(req, res, next) {
  try {
    const theme = await AdminTheme.findOne({ _id: req.params.id, deletedAt: null });
    if (!theme) return sendError(res, 'Theme not found', 404);
    if (!theme.isActive) return sendError(res, 'Cannot apply a disabled theme', 400);

    await AdminTheme.updateMany({ deletedAt: null }, { $set: { isApplied: false } });
    theme.isApplied = true;
    theme.updatedBy = req.user?.id || null;
    await theme.save();

    await logAudit(req, 'UPDATE', 'admin_theme', theme._id, { applied: theme.name });
    return sendSuccess(res, theme, `Theme "${theme.name}" applied to Admin`);
  } catch (err) {
    return next(err);
  }
}

export async function setDefaultAdminTheme(req, res, next) {
  try {
    const theme = await AdminTheme.findOne({ _id: req.params.id, deletedAt: null });
    if (!theme) return sendError(res, 'Theme not found', 404);

    await AdminTheme.updateMany({ deletedAt: null }, { $set: { isDefault: false } });
    theme.isDefault = true;
    theme.isActive = true;
    theme.updatedBy = req.user?.id || null;
    await theme.save();

    await logAudit(req, 'UPDATE', 'admin_theme', theme._id, { defaultTheme: theme.name });
    return sendSuccess(res, theme, `"${theme.name}" set as default Admin theme`);
  } catch (err) {
    return next(err);
  }
}

export async function toggleAdminThemeStatus(req, res, next) {
  try {
    const theme = await AdminTheme.findOne({ _id: req.params.id, deletedAt: null });
    if (!theme) return sendError(res, 'Theme not found', 404);
    if (theme.isApplied && theme.isActive) {
      return sendError(res, 'Cannot disable the currently applied Admin theme', 400);
    }
    theme.isActive = !theme.isActive;
    theme.updatedBy = req.user?.id || null;
    await theme.save();
    return sendSuccess(res, theme, `Theme ${theme.isActive ? 'enabled' : 'disabled'}`);
  } catch (err) {
    return next(err);
  }
}

export async function deleteAdminTheme(req, res, next) {
  try {
    const theme = await AdminTheme.findOne({ _id: req.params.id, deletedAt: null });
    if (!theme) return sendError(res, 'Theme not found', 404);
    if (theme.isApplied || theme.isDefault) {
      return sendError(res, 'Cannot delete the active or default Admin theme', 400);
    }
    theme.deletedAt = new Date();
    theme.updatedBy = req.user?.id || null;
    await theme.save();

    await logAudit(req, 'DELETE', 'admin_theme', theme._id, { name: theme.name });
    return sendSuccess(res, null, 'Admin theme deleted');
  } catch (err) {
    return next(err);
  }
}
