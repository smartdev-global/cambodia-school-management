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
  getStudentOverview,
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
import {
  getAcademicsOverview,
  getAcademicsOptions,
  academicYearCrud,
  setCurrentAcademicYear,
  shiftCrud,
  gradeCrud,
  subjectCrud,
  classroomCrud,
  getClassroomStudents,
  assignStudentAcademics,
  bulkAssignStudentsAcademics,
  getStudentSessionStats,
  replaceStudentCourse,
} from '../../controllers/adminAcademicsController.js';
import {
  branchCrud,
  setMainBranch,
  getAttendanceSheet,
  saveBulkAttendance,
  getAttendanceReport,
  certificateCrud,
  toggleCertificateStatus,
  certificateTemplateCrud,
  duplicateCertificateTemplate,
  toggleCertificateTemplateStatus,
  setDefaultCertificateTemplate,
  promotionCrud,
  togglePromotionStatus,
  calculatePromotionDiscount,
} from '../../controllers/adminOperationsController.js';
import {
  workConfirmationCrud,
  toggleWorkConfirmationStatus,
  financeCrud,
  getFinanceSummary,
  timetableCrud,
} from '../../controllers/adminErpController.js';
import {
  listInvoices,
  getInvoiceSummary,
  createInvoice,
  bulkGenerateInvoices,
  recordInvoicePayment,
  voidInvoicePayment,
  updateInvoiceNotes,
  deleteInvoice,
  getScoreSheet,
  saveBulkScores,
  getStudentReportCard,
  listPayrolls,
  generateMonthlyPayroll,
  updatePayroll,
  markPayrollPaid,
  voidPaidPayroll,
  deletePayroll,
} from '../../controllers/adminBillingErpController.js';
import {
  listShiftTransfers,
  createShiftTransfer,
  approveShiftTransfer,
  rejectShiftTransfer,
  deleteShiftTransfer,
} from '../../controllers/adminShiftTransferController.js';
import {
  getTeacherAttendanceSheet,
  saveBulkTeacherAttendance,
  getTeacherAttendanceReport,
  getOrUpdateBranchQrPoster,
  resetStudentDevice,
  resetTeacherDevice,
} from '../../controllers/adminTeacherAttendanceController.js';
import {
  listEnrolledFaces,
  enrollStudentFace,
  deleteStudentFace,
  scanFaceAttendance,
  getFaceAttendanceAnalytics,
  markUnscannedAbsentAndNotify,
  listEnrolledTeacherFaces,
  enrollTeacherFace,
  deleteTeacherFace,
  scanTeacherFaceAttendance,
  getTeacherFaceAttendanceAnalytics,
} from '../../controllers/adminFaceAttendanceController.js';
import {
  listLeaveRequests,
  createLeaveRequest,
  approveLeaveRequest,
  rejectLeaveRequest,
  deleteLeaveRequest,
} from '../../controllers/adminLeaveController.js';
import {
  previewBroadcastRecipients,
  sendBroadcast,
  listBroadcastHistory,
} from '../../controllers/adminBroadcastController.js';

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
router.get('/school/students/session-stats', requirePermission('school.students.manage'), getStudentSessionStats);
router.get('/school/students/:id/overview', requirePermission('school.students.manage'), getStudentOverview);
router.post('/school/students/:id/new-course', requirePermission('school.students.manage'), replaceStudentCourse);
router.get('/school/students', requirePermission('school.students.manage'), studentCrud.list);
router.post('/school/students', requirePermission('school.students.manage'), studentCrud.create);
router.post('/school/students/bulk-assign', requirePermission('school.students.manage'), bulkAssignStudentsAcademics);
router.put('/school/students/:id/assignment', requirePermission('school.students.manage'), assignStudentAcademics);
router.put('/school/students/:id', requirePermission('school.students.manage'), studentCrud.update);
router.delete('/school/students/:id', requirePermission('school.students.manage'), studentCrud.remove);

// School Management: Academics (Years, Shifts, Grades, Subjects, Classrooms)
router.get('/school/academics/overview', requireAnyPermission(['school.academics.manage', 'school.students.manage']), getAcademicsOverview);
router.get('/school/academics/options', requireAnyPermission(['school.academics.manage', 'school.students.manage']), getAcademicsOptions);

router.get('/school/academic-years', requireAnyPermission(['school.academics.manage', 'school.students.manage']), academicYearCrud.list);
router.post('/school/academic-years', requirePermission('school.academics.manage'), academicYearCrud.create);
router.patch('/school/academic-years/:id/set-current', requirePermission('school.academics.manage'), setCurrentAcademicYear);
router.put('/school/academic-years/:id', requirePermission('school.academics.manage'), academicYearCrud.update);
router.delete('/school/academic-years/:id', requirePermission('school.academics.manage'), academicYearCrud.remove);

router.get('/school/shifts', requireAnyPermission(['school.academics.manage', 'school.students.manage']), shiftCrud.list);
router.post('/school/shifts', requirePermission('school.academics.manage'), shiftCrud.create);
router.put('/school/shifts/:id', requirePermission('school.academics.manage'), shiftCrud.update);
router.delete('/school/shifts/:id', requirePermission('school.academics.manage'), shiftCrud.remove);

router.get('/school/grades', requireAnyPermission(['school.academics.manage', 'school.students.manage']), gradeCrud.list);
router.post('/school/grades', requirePermission('school.academics.manage'), gradeCrud.create);
router.put('/school/grades/:id', requirePermission('school.academics.manage'), gradeCrud.update);
router.delete('/school/grades/:id', requirePermission('school.academics.manage'), gradeCrud.remove);

router.get('/school/subjects', requireAnyPermission(['school.academics.manage', 'school.students.manage']), subjectCrud.list);
router.post('/school/subjects', requirePermission('school.academics.manage'), subjectCrud.create);
router.put('/school/subjects/:id', requirePermission('school.academics.manage'), subjectCrud.update);
router.delete('/school/subjects/:id', requirePermission('school.academics.manage'), subjectCrud.remove);

router.get('/school/classrooms', requireAnyPermission(['school.academics.manage', 'school.students.manage']), classroomCrud.list);
router.get('/school/classrooms/:id/students', requireAnyPermission(['school.academics.manage', 'school.students.manage']), getClassroomStudents);
router.post('/school/classrooms', requirePermission('school.academics.manage'), classroomCrud.create);
router.put('/school/classrooms/:id', requirePermission('school.academics.manage'), classroomCrud.update);
router.delete('/school/classrooms/:id', requirePermission('school.academics.manage'), classroomCrud.remove);

// School Operations: Branches, Attendance, Certificates, Promotions
router.get('/school/branches', requireAnyPermission(['school.branches.manage', 'school.academics.manage', 'school.students.manage', 'school.attendance.manage']), branchCrud.list);
router.post('/school/branches', requirePermission('school.branches.manage'), branchCrud.create);
router.patch('/school/branches/:id/set-main', requirePermission('school.branches.manage'), setMainBranch);
router.put('/school/branches/:id', requirePermission('school.branches.manage'), branchCrud.update);
router.delete('/school/branches/:id', requirePermission('school.branches.manage'), branchCrud.remove);

router.get('/school/attendance/sheet', requirePermission('school.attendance.manage'), getAttendanceSheet);
router.post('/school/attendance/bulk', requirePermission('school.attendance.manage'), saveBulkAttendance);
router.get('/school/attendance/report', requirePermission('school.attendance.manage'), getAttendanceReport);

router.get('/school/certificates', requirePermission('school.certificates.manage'), certificateCrud.list);
router.get('/school/certificates/:id', requirePermission('school.certificates.manage'), certificateCrud.getById);
router.post('/school/certificates', requirePermission('school.certificates.manage'), certificateCrud.create);
router.patch('/school/certificates/:id/status', requirePermission('school.certificates.manage'), toggleCertificateStatus);
router.put('/school/certificates/:id', requirePermission('school.certificates.manage'), certificateCrud.update);
router.delete('/school/certificates/:id', requirePermission('school.certificates.manage'), certificateCrud.remove);

router.get('/school/certificate-templates', requirePermission('school.certificates.manage'), certificateTemplateCrud.list);
router.post('/school/certificate-templates', requirePermission('school.certificates.manage'), certificateTemplateCrud.create);
router.post('/school/certificate-templates/:id/duplicate', requirePermission('school.certificates.manage'), duplicateCertificateTemplate);
router.patch('/school/certificate-templates/:id/toggle', requirePermission('school.certificates.manage'), toggleCertificateTemplateStatus);
router.patch('/school/certificate-templates/:id/set-default', requirePermission('school.certificates.manage'), setDefaultCertificateTemplate);
router.put('/school/certificate-templates/:id', requirePermission('school.certificates.manage'), certificateTemplateCrud.update);
router.delete('/school/certificate-templates/:id', requirePermission('school.certificates.manage'), certificateTemplateCrud.remove);

router.get('/school/promotions', requireAnyPermission(['school.promotions.manage', 'school.students.manage']), promotionCrud.list);
router.post('/school/promotions/calculate', requireAnyPermission(['school.promotions.manage', 'school.students.manage']), calculatePromotionDiscount);
router.post('/school/promotions', requirePermission('school.promotions.manage'), promotionCrud.create);
router.patch('/school/promotions/:id/toggle', requirePermission('school.promotions.manage'), togglePromotionStatus);
router.put('/school/promotions/:id', requirePermission('school.promotions.manage'), promotionCrud.update);
router.delete('/school/promotions/:id', requirePermission('school.promotions.manage'), promotionCrud.remove);

// School ERP: Teacher Work Confirmations, Income & Expense, Class Timetable
router.get('/school/work-confirmations', requirePermission('school.work_confirmations.manage'), workConfirmationCrud.list);
router.post('/school/work-confirmations', requirePermission('school.work_confirmations.manage'), workConfirmationCrud.create);
router.patch('/school/work-confirmations/:id/status', requirePermission('school.work_confirmations.manage'), toggleWorkConfirmationStatus);
router.put('/school/work-confirmations/:id', requirePermission('school.work_confirmations.manage'), workConfirmationCrud.update);
router.delete('/school/work-confirmations/:id', requirePermission('school.work_confirmations.manage'), workConfirmationCrud.remove);

router.get('/school/finance/summary', requirePermission('school.finance.manage'), getFinanceSummary);
router.get('/school/finance', requirePermission('school.finance.manage'), financeCrud.list);
router.post('/school/finance', requirePermission('school.finance.manage'), financeCrud.create);
router.put('/school/finance/:id', requirePermission('school.finance.manage'), financeCrud.update);
router.delete('/school/finance/:id', requirePermission('school.finance.manage'), financeCrud.remove);

router.get('/school/timetable', requirePermission('school.timetable.manage'), timetableCrud.list);
router.post('/school/timetable', requirePermission('school.timetable.manage'), timetableCrud.create);
router.put('/school/timetable/:id', requirePermission('school.timetable.manage'), timetableCrud.update);
router.delete('/school/timetable/:id', requirePermission('school.timetable.manage'), timetableCrud.remove);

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

// School ERP: Tuition Invoices & Receipts
router.get('/school/invoices/summary', requirePermission('school.invoices.manage'), getInvoiceSummary);
router.get('/school/invoices', requirePermission('school.invoices.manage'), listInvoices);
router.post('/school/invoices/bulk-generate', requirePermission('school.invoices.manage'), bulkGenerateInvoices);
router.post('/school/invoices/:id/payments', requirePermission('school.invoices.manage'), recordInvoicePayment);
router.delete('/school/invoices/:id/payments/:paymentId', requirePermission('school.invoices.manage'), voidInvoicePayment);
router.patch('/school/invoices/:id/notes', requirePermission('school.invoices.manage'), updateInvoiceNotes);
router.post('/school/invoices', requirePermission('school.invoices.manage'), createInvoice);
router.delete('/school/invoices/:id', requirePermission('school.invoices.manage'), deleteInvoice);

// School ERP: Exams, Grades & Report Cards
router.get('/school/grades/sheet', requirePermission('school.grades.manage'), getScoreSheet);
router.post('/school/grades/bulk', requirePermission('school.grades.manage'), saveBulkScores);
router.get('/school/grades/report-card/:studentId', requirePermission('school.grades.manage'), getStudentReportCard);

// School ERP: Teacher Monthly Payroll & Payslips
router.get('/school/payroll', requirePermission('school.payroll.manage'), listPayrolls);
router.post('/school/payroll/generate', requirePermission('school.payroll.manage'), generateMonthlyPayroll);
router.post('/school/payroll/:id/pay', requirePermission('school.payroll.manage'), markPayrollPaid);
router.post('/school/payroll/:id/void', requirePermission('school.payroll.manage'), voidPaidPayroll);
router.put('/school/payroll/:id', requirePermission('school.payroll.manage'), updatePayroll);
router.delete('/school/payroll/:id', requirePermission('school.payroll.manage'), deletePayroll);

// School ERP: Student Shift / Time Transfers
router.get('/school/shift-transfers', requirePermission('school.students.manage'), listShiftTransfers);
router.post('/school/shift-transfers', requirePermission('school.students.manage'), createShiftTransfer);
router.post('/school/shift-transfers/:id/apply', requirePermission('school.students.manage'), approveShiftTransfer);
router.post('/school/shift-transfers/:id/reject', requirePermission('school.students.manage'), rejectShiftTransfer);
router.delete('/school/shift-transfers/:id', requirePermission('school.students.manage'), deleteShiftTransfer);

// School ERP: Teacher Attendance & Branch Wall QR Poster
router.get('/school/teacher-attendance/sheet', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), getTeacherAttendanceSheet);
router.post('/school/teacher-attendance/bulk', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), saveBulkTeacherAttendance);
router.get('/school/teacher-attendance/report', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), getTeacherAttendanceReport);
router.post('/school/branches/:id/qr-poster', requireAnyPermission(['school.branches.manage', 'school.attendance.manage', 'school.teachers.manage']), getOrUpdateBranchQrPoster);
router.post('/school/students/:id/reset-device', requirePermission('school.students.manage'), resetStudentDevice);
router.post('/school/teachers/:id/reset-device', requirePermission('school.teachers.manage'), resetTeacherDevice);

// School ERP: AI Face Recognition Attendance (Students)
router.get('/school/face-attendance/enrolled', requirePermission('school.attendance.manage'), listEnrolledFaces);
router.post('/school/face-attendance/enroll', requirePermission('school.attendance.manage'), enrollStudentFace);
router.delete('/school/face-attendance/enroll/:studentId', requirePermission('school.attendance.manage'), deleteStudentFace);
router.post('/school/face-attendance/scan', requirePermission('school.attendance.manage'), scanFaceAttendance);
router.get('/school/face-attendance/analytics', requirePermission('school.attendance.manage'), getFaceAttendanceAnalytics);
router.post('/school/face-attendance/notify-absent', requirePermission('school.attendance.manage'), markUnscannedAbsentAndNotify);

// School ERP: AI Face Recognition Attendance (Teachers / Staff)
router.get('/school/face-attendance/teachers/enrolled', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), listEnrolledTeacherFaces);
router.post('/school/face-attendance/teachers/enroll', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), enrollTeacherFace);
router.delete('/school/face-attendance/teachers/enroll/:teacherId', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), deleteTeacherFace);
router.post('/school/face-attendance/teachers/scan', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), scanTeacherFaceAttendance);
router.get('/school/face-attendance/teachers/analytics', requireAnyPermission(['school.attendance.manage', 'school.teachers.manage']), getTeacherFaceAttendanceAnalytics);

// School ERP: Leave Requests & Auto-Attendance Sync
router.get('/school/leaves', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.teachers.manage']), listLeaveRequests);
router.post('/school/leaves', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.teachers.manage']), createLeaveRequest);
router.post('/school/leaves/:id/approve', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.teachers.manage']), approveLeaveRequest);
router.post('/school/leaves/:id/reject', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.teachers.manage']), rejectLeaveRequest);
router.delete('/school/leaves/:id', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.teachers.manage']), deleteLeaveRequest);

// School ERP: Broadcast / Announcements Center
router.get('/school/broadcasts/preview', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.invoices.manage']), previewBroadcastRecipients);
router.post('/school/broadcasts/send', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.invoices.manage']), sendBroadcast);
router.get('/school/broadcasts/history', requireAnyPermission(['school.attendance.manage', 'school.students.manage', 'school.invoices.manage']), listBroadcastHistory);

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
