import { Router } from 'express';
import {
  getPublicSettings,
  getPublicMenus,
  getPublicHomepage,
  getPublicPageBySlug,
  getPublicCategories,
  getPublicContents,
  getPublicContentBySlug,
  getPublicEvents,
  getPublicEventBySlug,
  getPublicGalleries,
  getPublicDocuments,
  getPublicTeachers,
  getPublicSeo,
  getPublicForms,
  getPublicFormBySlug,
  getCambodiaAddresses,
  reverseGeocodePublic,
  submitPublicInquiry,
  inquiryCreateSchema,
} from '../../controllers/publicController.js';
import { validateBody } from '../../middlewares/validate.js';
import { inquiryLimiter } from '../../middlewares/rateLimit.js';

const router = Router();

router.get('/settings', getPublicSettings);
router.get('/menus', getPublicMenus);
router.get('/homepage', getPublicHomepage);
router.get('/pages/:slug', getPublicPageBySlug);
router.get('/categories', getPublicCategories);
router.get('/contents', getPublicContents);
router.get('/contents/:slug', getPublicContentBySlug);
router.get('/events', getPublicEvents);
router.get('/events/:slug', getPublicEventBySlug);
router.get('/galleries', getPublicGalleries);
router.get('/documents', getPublicDocuments);
router.get('/teachers', getPublicTeachers);
router.get('/seo', getPublicSeo);
router.get('/forms', getPublicForms);
router.get('/forms/:slug', getPublicFormBySlug);
router.get('/cambodia-addresses', getCambodiaAddresses);
router.get('/cambodia-addresses/reverse-geocode', reverseGeocodePublic);
router.post('/inquiries', inquiryLimiter, validateBody(inquiryCreateSchema), submitPublicInquiry);

export default router;
