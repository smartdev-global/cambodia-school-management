import { Router } from 'express';
import { authenticate, requirePermission, requireAnyPermission } from '../../middlewares/auth.js';
import { uploadMiddleware } from '../../middlewares/upload.js';
import { validateBody } from '../../middlewares/validate.js';
import {
  getWebsiteOverview,
  menuCrud,
  reorderMenus,
  pageCrud,
  getPageRevisions,
  restorePageRevision,
  categoryCrud,
  contentCrud,
  submitContentForReview,
  approveContent,
  publishContent,
  getContentRevisions,
  restoreContentRevision,
  sectionCrud,
  reorderSections,
  bannerCrud,
  reorderBanners,
  popupCrud,
  eventCrud,
  documentCrud,
  seoCrud,
  galleryCrud,
  listGalleryItems,
  addGalleryItem,
  updateGalleryItem,
  removeGalleryItem,
  mediaCrud,
  uploadMedia,
  updateMediaItem,
  deleteMediaFile,
  getAdminSettings,
  updateAdminSettings,
  inquiryCrud,
  inquiryUpdateSchema,
  convertInquiryToStudent,
  websiteFormSchema,
  listForms,
  getFormById,
  createForm,
  updateForm,
  resetFormTemplate,
  deleteForm,
  syncCambodiaAddresses,
} from '../../controllers/adminCmsController.js';
import {
  listAllPermissions,
  roleCrud,
  updateRoleSafe,
  deleteRoleSafe,
  userCrud,
  teacherCrud,
  toggleTeacherPublicApproval,
  studentCrud,
  listAuditLogs,
} from '../../controllers/adminRbacSchoolController.js';
import {
  adminThemeSchema,
  getActiveAdminTheme,
  listAdminThemes,
  createAdminTheme,
  updateAdminTheme,
  applyAdminTheme,
  setDefaultAdminTheme,
  toggleAdminThemeStatus,
  deleteAdminTheme,
} from '../../controllers/adminThemeController.js';
import {
  careerJobSchema,
  careerApplicationUpdateSchema,
  getCareersOverview,
  listCareerJobs,
  getCareerJobById,
  createCareerJob,
  updateCareerJob,
  deleteCareerJob,
  listCareerApplications,
  getCareerApplicationById,
  updateCareerApplication,
  deleteCareerApplication,
  convertApplicationToTeacher,
} from '../../controllers/adminCareersController.js';

const router = Router();
router.use(authenticate);

// Overview
router.get('/website/overview', requirePermission('website.view'), getWebsiteOverview);

// Menus
router.get('/website/menus', requirePermission('website.menu.view'), menuCrud.list);
router.post('/website/menus', requirePermission('website.menu.create'), menuCrud.create);
router.put('/website/menus/reorder', requirePermission('website.menu.edit'), reorderMenus);
router.put('/website/menus/:id', requirePermission('website.menu.edit'), menuCrud.update);
router.delete('/website/menus/:id', requirePermission('website.menu.delete'), menuCrud.remove);

// Pages
router.get('/website/pages', requirePermission('website.page.view'), pageCrud.list);
router.get('/website/pages/:id', requirePermission('website.page.view'), pageCrud.getById);
router.post('/website/pages', requirePermission('website.page.create'), pageCrud.create);
router.put('/website/pages/:id', requirePermission('website.page.edit'), pageCrud.update);
router.delete('/website/pages/:id', requirePermission('website.page.delete'), pageCrud.remove);
router.get('/website/pages/:id/revisions', requirePermission('website.page.view'), getPageRevisions);
router.post('/website/pages/:id/revisions/:revisionId/restore', requirePermission('website.page.edit'), restorePageRevision);

// Categories
router.get('/website/categories', requirePermission('website.view'), categoryCrud.list);
router.post('/website/categories', requirePermission('website.category.manage'), categoryCrud.create);
router.put('/website/categories/:id', requirePermission('website.category.manage'), categoryCrud.update);
router.delete('/website/categories/:id', requirePermission('website.category.manage'), categoryCrud.remove);

// Contents (Articles / News / Announcements)
router.get('/website/contents', requirePermission('website.view'), contentCrud.list);
router.get('/website/contents/:id', requirePermission('website.view'), contentCrud.getById);
router.post('/website/contents', requirePermission('website.content.create'), contentCrud.create);
router.put('/website/contents/:id', requirePermission('website.content.edit'), contentCrud.update);
router.delete('/website/contents/:id', requirePermission('website.content.edit'), contentCrud.remove);
router.patch('/website/contents/:id/submit', requirePermission('website.content.edit'), submitContentForReview);
router.patch('/website/contents/:id/approve', requirePermission('website.content.approve'), approveContent);
router.patch('/website/contents/:id/publish', requirePermission('website.content.publish'), publishContent);
router.get('/website/contents/:id/revisions', requirePermission('website.view'), getContentRevisions);
router.post('/website/contents/:id/revisions/:revisionId/restore', requirePermission('website.content.edit'), restoreContentRevision);

// Homepage Builder Sections
router.get('/website/sections', requirePermission('website.view'), sectionCrud.list);
router.post('/website/sections', requirePermission('website.page.create'), sectionCrud.create);
router.put('/website/sections/reorder', requirePermission('website.page.edit'), reorderSections);
router.put('/website/sections/:id', requirePermission('website.page.edit'), sectionCrud.update);
router.delete('/website/sections/:id', requirePermission('website.page.delete'), sectionCrud.remove);

// Banners
router.get('/website/banners', requirePermission('website.view'), bannerCrud.list);
router.post('/website/banners', requirePermission('website.page.create'), bannerCrud.create);
router.put('/website/banners/reorder', requirePermission('website.page.edit'), reorderBanners);
router.put('/website/banners/:id', requirePermission('website.page.edit'), bannerCrud.update);
router.delete('/website/banners/:id', requirePermission('website.page.delete'), bannerCrud.remove);

// Ads Pop-ups
router.get('/website/popups', requirePermission('website.view'), popupCrud.list);
router.post('/website/popups', requirePermission('website.page.create'), popupCrud.create);
router.put('/website/popups/:id', requirePermission('website.page.edit'), popupCrud.update);
router.delete('/website/popups/:id', requirePermission('website.page.delete'), popupCrud.remove);

// Events
router.get('/website/events', requirePermission('website.view'), eventCrud.list);
router.post('/website/events', requirePermission('website.content.create'), eventCrud.create);
router.put('/website/events/:id', requirePermission('website.content.edit'), eventCrud.update);
router.delete('/website/events/:id', requirePermission('website.content.edit'), eventCrud.remove);

// Galleries & Items
router.get('/website/galleries', requirePermission('website.view'), galleryCrud.list);
router.post('/website/galleries', requirePermission('website.media.manage'), galleryCrud.create);
router.put('/website/galleries/:id', requirePermission('website.media.manage'), galleryCrud.update);
router.delete('/website/galleries/:id', requirePermission('website.media.manage'), galleryCrud.remove);
router.get('/website/galleries/:id/items', requirePermission('website.view'), listGalleryItems);
router.post('/website/galleries/:id/items', requirePermission('website.media.manage'), addGalleryItem);
router.put('/website/galleries/:id/items/:itemId', requirePermission('website.media.manage'), updateGalleryItem);
router.delete('/website/galleries/:id/items/:itemId', requirePermission('website.media.manage'), removeGalleryItem);

// Media Library
router.get('/website/media', requirePermission('website.view'), mediaCrud.list);
router.post('/website/media/upload', requireAnyPermission('website.media.manage', 'school.teachers.manage', 'school.students.manage'), uploadMiddleware.single('file'), uploadMedia);
router.put('/website/media/:id', requirePermission('website.media.manage'), uploadMiddleware.single('file'), updateMediaItem);
router.delete('/website/media/:id', requirePermission('website.media.manage'), deleteMediaFile);

// Documents
router.get('/website/documents', requirePermission('website.view'), documentCrud.list);
router.post('/website/documents', requirePermission('website.media.manage'), documentCrud.create);
router.put('/website/documents/:id', requirePermission('website.media.manage'), documentCrud.update);
router.delete('/website/documents/:id', requirePermission('website.media.manage'), documentCrud.remove);

// SEO
router.get('/website/seo', requirePermission('website.view'), seoCrud.list);
router.post('/website/seo', requirePermission('website.seo.manage'), seoCrud.create);
router.put('/website/seo/:id', requirePermission('website.seo.manage'), seoCrud.update);
router.delete('/website/seo/:id', requirePermission('website.seo.manage'), seoCrud.remove);

// Settings
router.get('/website/settings', requirePermission('website.view'), getAdminSettings);
router.put('/website/settings', requirePermission('website.settings.manage'), updateAdminSettings);
router.post('/website/cambodia-addresses/sync', requirePermission('website.settings.manage'), syncCambodiaAddresses);

// Inquiries
router.get('/website/inquiries', requirePermission('website.inquiries.manage'), inquiryCrud.list);
router.put('/website/inquiries/:id', requirePermission('website.inquiries.manage'), validateBody(inquiryUpdateSchema), inquiryCrud.update);
router.post('/website/inquiries/:id/convert-student', requirePermission('website.inquiries.manage', 'school.students.manage'), convertInquiryToStudent);
router.delete('/website/inquiries/:id', requirePermission('website.inquiries.manage'), inquiryCrud.remove);

// Dynamic Forms
router.get('/website/forms', requirePermission('website.view'), listForms);
router.get('/website/forms/:id', requirePermission('website.view'), getFormById);
router.post('/website/forms', requirePermission('website.inquiries.manage'), validateBody(websiteFormSchema), createForm);
router.put('/website/forms/:id', requirePermission('website.inquiries.manage'), validateBody(websiteFormSchema), updateForm);
router.post('/website/forms/:id/reset-template', requirePermission('website.inquiries.manage'), resetFormTemplate);
router.delete('/website/forms/:id', requirePermission('website.inquiries.manage'), deleteForm);

// School Management: Teachers & Staff
router.get('/school/teachers', requirePermission('school.teachers.manage'), teacherCrud.list);
router.post('/school/teachers', requirePermission('school.teachers.manage'), teacherCrud.create);
router.put('/school/teachers/:id', requirePermission('school.teachers.manage'), teacherCrud.update);
router.patch('/school/teachers/:id/public-approval', requirePermission('school.teachers.manage'), toggleTeacherPublicApproval);
router.delete('/school/teachers/:id', requirePermission('school.teachers.manage'), teacherCrud.remove);

// School Management: Private Students
router.get('/school/students', requirePermission('school.students.manage'), studentCrud.list);
router.post('/school/students', requirePermission('school.students.manage'), studentCrud.create);
router.put('/school/students/:id', requirePermission('school.students.manage'), studentCrud.update);
router.delete('/school/students/:id', requirePermission('school.students.manage'), studentCrud.remove);

// School Management: Careers & Tech Teacher Recruitment
router.get('/school/careers/overview', requirePermission('school.careers.manage'), getCareersOverview);
router.get('/school/careers/jobs', requirePermission('school.careers.manage'), listCareerJobs);
router.get('/school/careers/jobs/:id', requirePermission('school.careers.manage'), getCareerJobById);
router.post('/school/careers/jobs', requirePermission('school.careers.manage'), validateBody(careerJobSchema), createCareerJob);
router.put('/school/careers/jobs/:id', requirePermission('school.careers.manage'), validateBody(careerJobSchema), updateCareerJob);
router.delete('/school/careers/jobs/:id', requirePermission('school.careers.manage'), deleteCareerJob);
router.get('/school/careers/applications', requirePermission('school.careers.manage'), listCareerApplications);
router.get('/school/careers/applications/:id', requirePermission('school.careers.manage'), getCareerApplicationById);
router.put(
  '/school/careers/applications/:id',
  requirePermission('school.careers.manage'),
  validateBody(careerApplicationUpdateSchema),
  updateCareerApplication
);
router.delete('/school/careers/applications/:id', requirePermission('school.careers.manage'), deleteCareerApplication);
router.post(
  '/school/careers/applications/:id/convert-teacher',
  requirePermission('school.careers.manage'),
  convertApplicationToTeacher
);

// RBAC & Audit Logs
router.get('/rbac/permissions', requirePermission('rbac.manage'), listAllPermissions);
router.get('/rbac/roles', requirePermission('rbac.manage'), roleCrud.list);
router.post('/rbac/roles', requirePermission('rbac.manage'), roleCrud.create);
router.put('/rbac/roles/:id', requirePermission('rbac.manage'), updateRoleSafe);
router.delete('/rbac/roles/:id', requirePermission('rbac.manage'), deleteRoleSafe);

router.get('/rbac/users', requirePermission('rbac.manage'), userCrud.list);
router.post('/rbac/users', requirePermission('rbac.manage'), userCrud.create);
router.put('/rbac/users/:id', requirePermission('rbac.manage'), userCrud.update);
router.delete('/rbac/users/:id', requirePermission('rbac.manage'), userCrud.remove);

router.get('/audit-logs', requirePermission('rbac.manage'), listAuditLogs);

// Admin-Only Themes & Contrast Studio
router.get('/themes/active', getActiveAdminTheme);
router.get('/themes', requireAnyPermission(['website.settings.manage', 'rbac.manage']), listAdminThemes);
router.post('/themes', requireAnyPermission(['website.settings.manage', 'rbac.manage']), validateBody(adminThemeSchema), createAdminTheme);
router.put('/themes/:id', requireAnyPermission(['website.settings.manage', 'rbac.manage']), validateBody(adminThemeSchema), updateAdminTheme);
router.patch('/themes/:id/apply', requireAnyPermission(['website.settings.manage', 'rbac.manage']), applyAdminTheme);
router.patch('/themes/:id/default', requireAnyPermission(['website.settings.manage', 'rbac.manage']), setDefaultAdminTheme);
router.patch('/themes/:id/toggle', requireAnyPermission(['website.settings.manage', 'rbac.manage']), toggleAdminThemeStatus);
router.delete('/themes/:id', requireAnyPermission(['website.settings.manage', 'rbac.manage']), deleteAdminTheme);

export default router;
