import { Router } from 'express';
import {
  getPublicSettings,
  getPublicMenus,
  getPublicHomepage,
  getPublicPages,
  getPublicPageBySlug,
  getPublicCategories,
  getPublicContents,
  getPublicContentBySlug,
  getPublicEvents,
  getPublicEventBySlug,
  getPublicGalleries,
  getPublicDocuments,
  getPublicBranches,
  verifyPublicCertificate,
  getPublicGrades,
  getPublicTeachers,
  getPublicSeo,
  getPublicPopups,
  getPublicForms,
  getPublicFormBySlug,
  getCambodiaAddresses,
  reverseGeocodePublic,
  submitPublicInquiry,
  inquiryCreateSchema,
  submitPublicEnrollment,
  enrollmentCreateSchema,
  getPublicEnrollmentStatus,
  getPublicSearch,
  getPublicCareers,
  getPublicCareerBySlug,
  uploadPublicCareerCv,
  submitPublicCareerApplication,
  careerApplicationCreateSchema,
  getPublicCareerApplicationStatus,
  proxyCloudinaryPdf,
  portalLookupSchema,
  portalLeaveRequestSchema,
  lookupParentPortal,
  submitParentPortalLeaveRequest,
} from '../../controllers/publicController.js';
import {
  getPublicQrBranchInfo,
  submitPublicQrAttendanceScan,
} from '../../controllers/adminTeacherAttendanceController.js';
import { validateBody } from '../../middlewares/validate.js';
import { inquiryLimiter } from '../../middlewares/rateLimit.js';
import { uploadMiddleware } from '../../middlewares/upload.js';

const router = Router();

router.use((req, res, next) => {
  if (req.method === 'GET') {
    res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=60');
  }
  next();
});

router.get('/settings', getPublicSettings);
router.get('/menus', getPublicMenus);
router.get('/homepage', getPublicHomepage);
router.get('/pages', getPublicPages);
router.get('/pages/:slug', getPublicPageBySlug);
router.get('/categories', getPublicCategories);
router.get('/contents', getPublicContents);
router.get('/contents/:slug', getPublicContentBySlug);
router.get('/events', getPublicEvents);
router.get('/events/:slug', getPublicEventBySlug);
router.get('/galleries', getPublicGalleries);
router.get('/documents', getPublicDocuments);
router.get('/branches', getPublicBranches);
function noStore(_req, res, next) {
  res.setHeader('Cache-Control', 'no-store');
  return next();
}

router.get('/certificates/verify', noStore, inquiryLimiter, verifyPublicCertificate);
router.get('/attendance/branch-info', noStore, inquiryLimiter, getPublicQrBranchInfo);
router.post('/attendance/qr-scan', inquiryLimiter, submitPublicQrAttendanceScan);
router.get('/grades', getPublicGrades);
router.get('/teachers', getPublicTeachers);
router.get('/seo', getPublicSeo);
router.get('/search', getPublicSearch);
router.get('/popups', getPublicPopups);
router.get('/forms', getPublicForms);
router.get('/forms/:slug', getPublicFormBySlug);
router.get('/cambodia-addresses', getCambodiaAddresses);
router.get('/cambodia-addresses/reverse-geocode', inquiryLimiter, reverseGeocodePublic);
router.post('/inquiries', inquiryLimiter, validateBody(inquiryCreateSchema), submitPublicInquiry);
router.post('/enrollments', inquiryLimiter, validateBody(enrollmentCreateSchema), submitPublicEnrollment);
router.get('/enrollments/status', noStore, inquiryLimiter, getPublicEnrollmentStatus);
router.get('/careers', getPublicCareers);
router.get('/pdf-proxy', inquiryLimiter, proxyCloudinaryPdf);
router.get('/careers/applications/status', noStore, inquiryLimiter, getPublicCareerApplicationStatus);
router.post('/careers/upload-cv', inquiryLimiter, uploadMiddleware.single('file'), uploadPublicCareerCv);
router.get('/careers/:slug', getPublicCareerBySlug);
router.post('/careers/:slug/apply', inquiryLimiter, validateBody(careerApplicationCreateSchema), submitPublicCareerApplication);
router.post('/portal/lookup', noStore, inquiryLimiter, validateBody(portalLookupSchema), lookupParentPortal);
router.post('/portal/leave-request', noStore, inquiryLimiter, validateBody(portalLeaveRequestSchema), submitParentPortalLeaveRequest);

export default router;
