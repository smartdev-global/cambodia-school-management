import bcrypt from 'bcryptjs';
import { DEFAULT_ROLES } from '../config/permissions.js';
import {
  buildRoboticsPages,
  buildRoboticsSections,
  seedMenusForRobotics,
} from './roboticsCmsData.js';
import {
  Role,
  User,
  TeacherStaff,
  Student,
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
  WebsiteSeo,
} from '../models/index.js';

export async function seedDatabase({ clearExisting = false } = {}) {
  if (clearExisting) {
    await Promise.all([
      Role.deleteMany({}),
      User.deleteMany({}),
      TeacherStaff.deleteMany({}),
      Student.deleteMany({}),
      WebsiteSettings.deleteMany({}),
      WebsiteMenu.deleteMany({}),
      WebsitePage.deleteMany({}),
      WebsitePageSection.deleteMany({}),
      WebsiteCategory.deleteMany({}),
      WebsiteContent.deleteMany({}),
      WebsiteBanner.deleteMany({}),
      WebsiteEvent.deleteMany({}),
      WebsiteGallery.deleteMany({}),
      WebsiteGalleryItem.deleteMany({}),
      WebsiteDocument.deleteMany({}),
      WebsiteSeo.deleteMany({}),
    ]);
  }

  // 1. Seed Roles
  const roleMap = {};
  for (const r of DEFAULT_ROLES) {
    let role = await Role.findOne({ slug: r.slug });
    if (!role) {
      role = await Role.create(r);
    }
    roleMap[r.slug] = role;
  }

  // 2. Seed Users
  const existingAdmin = await User.findOne({ email: 'admin@cambodiaschool.edu.kh' });
  let adminUser = existingAdmin;
  if (!adminUser) {
    const salt = await bcrypt.genSalt(10);
    adminUser = await User.create({
      fullName: 'Sokha Chan (Super Admin)',
      email: 'admin@cambodiaschool.edu.kh',
      passwordHash: await bcrypt.hash('Admin@123', salt),
      role: roleMap['super-admin']._id,
      isActive: true,
    });
    await User.create([
      {
        fullName: 'Dara Pich (Website Manager)',
        email: 'manager@cambodiaschool.edu.kh',
        passwordHash: await bcrypt.hash('Manager@123', salt),
        role: roleMap['website-manager']._id,
        isActive: true,
      },
      {
        fullName: 'Bopha Keo (Content Author)',
        email: 'author@cambodiaschool.edu.kh',
        passwordHash: await bcrypt.hash('Author@123', salt),
        role: roleMap['content-author']._id,
        isActive: true,
      },
      {
        fullName: 'Vanna Lim (Admission Officer)',
        email: 'admissions@cambodiaschool.edu.kh',
        passwordHash: await bcrypt.hash('Admission@123', salt),
        role: roleMap['admission-officer']._id,
        isActive: true,
      },
    ]);
  }

  // 3. Seed Website Settings
  if ((await WebsiteSettings.countDocuments()) === 0) {
    await WebsiteSettings.create({
      key: 'default',
      schoolName: {
        km: 'សាលារៀន រ៉ូបូថេក អាខាដឺមី សៀមរាប',
        en: 'RoboTech Academy Siem Reap',
      },
      tagline: {
        km: 'បច្ចេកវិទ្យា រ៉ូបូត នវានុវត្តន៍ និងគុណភាពអប់រំ',
        en: 'Robotics, STEM & Bilingual Academic Excellence',
      },
      logoUrl: '/images/school-logo.jpg',
      email: 'info@robotechsiemreap.edu.kh',
      phone: '+855 63 888 999',
      address: {
        km: 'ផ្លូវជាតិលេខ ៦ ក្រុងសៀមរាប ខេត្តសៀមរាប',
        en: 'National Road 6, Krong Siem Reap, Cambodia',
      },
      workingHours: {
        km: 'ច័ន្ទ - សៅរ៍៖ ៧:០០ ព្រឹក - ៥:០០ ល្ងាច',
        en: 'Mon - Sat: 7:00 AM - 5:00 PM',
      },
      socialLinks: {
        facebook: 'https://facebook.com/cambodiaschool',
        telegram: 'https://t.me/cambodiaschool',
        youtube: 'https://youtube.com/@cambodiaschool',
      },
      footerDescription: {
        km: 'ផ្តល់ការអប់រំកម្មវិធីជាតិ និងអន្តរជាតិពីថ្នាក់មត្តេយ្យដល់ថ្នាក់ទី១២ នៅរាជធានីភ្នំពេញ។',
        en: 'Delivering bilingual Khmer & International education from Kindergarten to Grade 12 in Phnom Penh.',
      },
      copyrightText: {
        km: '© ២០២៦ សាលារៀនអន្តរជាតិ ព្រះនរោត្តម កម្ពុជា។ រក្សាសិទ្ធិគ្រប់យ៉ាង។',
        en: '© 2026 Preah Norodom Cambodia International School. All rights reserved.',
      },
      defaultLanguage: 'en',
      createdBy: adminUser._id,
    });
  }

  // 4. Seed Pages
  if ((await WebsitePage.countDocuments()) === 0) {
    const now = new Date();
    const pagesData = buildRoboticsPages(now);

    await WebsitePage.insertMany(
      pagesData.map((p) => ({ ...p, createdBy: adminUser._id }))
    );
  }

  // 5. Seed Menus
  if ((await WebsiteMenu.countDocuments()) === 0) {
    await seedMenusForRobotics(WebsiteMenu);
  }

  // 6. Seed Homepage Builder Sections (All 12 sections)
  if ((await WebsitePageSection.countDocuments()) === 0) {
    await WebsitePageSection.insertMany(buildRoboticsSections());
  }

  // 7. Seed Banners
  if ((await WebsiteBanner.countDocuments()) === 0) {
    await WebsiteBanner.create({
      title: { km: 'បើកទទួលចុះឈ្មោះសិស្សថ្មី ឆ្នាំសិក្សា ២០២៦-២០២៧', en: '2026–2027 Admissions Now Open' },
      subtitle: { km: 'ផ្តល់ជូនអាហារូបករណ៍រហូតដល់ ៣០% សម្រាប់ការចុះឈ្មោះមុនកាលកំណត់', en: 'Up to 30% early-bird merit scholarships available for new students.' },
      imageUrl: '/images/banner-campus.svg',
      ctaLabel: { km: 'ដាក់ពាក្យឥឡូវនេះ', en: 'Apply Now' },
      ctaUrl: '/admissions',
      placement: 'hero',
      order: 1,
      status: 'published',
    });
  }

  // 8. Seed Categories & Contents
  if ((await WebsiteCategory.countDocuments()) === 0) {
    const newsCat = await WebsiteCategory.create({
      name: { km: 'ព័ត៌មានសាលា', en: 'School News' },
      slug: 'school-news',
      description: { km: 'ព័ត៌មានទូទៅរបស់សាលា', en: 'Official campus news and highlights' },
      order: 1,
      isActive: true,
    });
    const achCat = await WebsiteCategory.create({
      name: { km: 'សមិទ្ធផលសិស្ស', en: 'Student Achievements' },
      slug: 'student-achievements',
      parentId: newsCat._id,
      order: 2,
      isActive: true,
    });

    await WebsiteContent.insertMany([
      {
        title: { km: 'សិស្សថ្នាក់ទី១២ ទទួលបានជ័យលាភីគណិតវិទ្យាថ្នាក់ជាតិ', en: 'Grade 12 Students Win National Math Olympiad Gold' },
        slug: 'grade-12-national-math-olympiad-gold',
        excerpt: { km: 'សិស្ស ៣ នាក់បានឈ្នះមេដាយមាសក្នុងការប្រកួតគណិតវិទ្យា។', en: 'Three senior students brought home gold medals at the Cambodia National Mathematics Olympiad.' },
        body: { km: '<p>សូមអបអរសាទរដល់សិស្សានុសិស្សថ្នាក់ទី១២ ដែលបានខិតខំប្រឹងប្រែង និងទទួលបានជ័យលាភីមេដាយមាសថ្នាក់ជាតិ។</p>', en: '<p>Congratulations to our Grade 12 Mathematics team for securing top honors at the National Olympiad held in Phnom Penh.</p>' },
        type: 'news',
        categoryId: achCat._id,
        authorId: adminUser._id,
        featuredImage: '/images/news-olympiad.svg',
        approvalStatus: 'approved',
        status: 'published',
        publishedAt: new Date(),
        isFeatured: true,
      },
      {
        title: { km: 'សេចក្តីជូនដំណឹងស្តីពីការបើកបវេសនកាលថ្មី', en: 'New Academic Year Orientation Schedule' },
        slug: 'new-academic-year-orientation-schedule',
        excerpt: { km: 'កាលបរិច្ឆេទជួបជុំមាតាបិតា និងសិស្សថ្មី។', en: 'Important dates for parent orientation, uniform collection, and first day of classes.' },
        body: { km: '<p>សូមមាតាបិតា និងសិស្សានុសិស្សអញ្ជើញចូលរួមកម្មវិធីតម្រង់ទិសនាពេលខាងមុខ។</p>', en: '<p>Parents and students are invited to attend our campus orientation prior to the start of classes.</p>' },
        type: 'announcement',
        categoryId: newsCat._id,
        authorId: adminUser._id,
        featuredImage: '/images/news-orientation.svg',
        approvalStatus: 'approved',
        status: 'published',
        publishedAt: new Date(),
      },
      {
        title: { km: 'អត្ថបទព្រាង (មិនទាន់ផ្សាយ)', en: 'Internal Draft Article (Unpublished)' },
        slug: 'internal-draft-article',
        excerpt: { km: 'អត្ថបទព្រាងសម្រាប់សាកល្បង', en: 'Draft content that must remain hidden from public API.' },
        body: { km: '<p>ព្រាង</p>', en: '<p>Draft body</p>' },
        type: 'article',
        categoryId: newsCat._id,
        authorId: adminUser._id,
        approvalStatus: 'draft',
        status: 'draft',
      },
    ]);
  }

  // 9. Seed Events
  if ((await WebsiteEvent.countDocuments()) === 0) {
    const nextMonth = new Date(Date.now() + 1000 * 60 * 60 * 24 * 20);
    await WebsiteEvent.create({
      title: { km: 'ទិវាវិទ្យាសាស្ត្រ និងបច្ចេកវិទ្យាប្រចាំឆ្នាំ', en: 'Annual STEM & Robotics Fair 2026' },
      slug: 'annual-stem-robotics-fair-2026',
      description: { km: 'ការតាំងពិព័រណ៍គម្រោងវិទ្យាសាស្ត្ររបស់សិស្សានុសិស្ស។', en: 'Explore student-built robotics, coding projects, and science experiments on campus.' },
      startDate: nextMonth,
      location: { km: 'សាលប្រជុំធំ សាលារៀនអន្តរជាតិ ព្រះនរោត្តម', en: 'Main Auditorium, Phnom Penh Campus' },
      coverImage: '/images/event-stem.svg',
      status: 'published',
      publishedAt: new Date(),
    });
  }

  // 10. Seed Galleries
  if ((await WebsiteGallery.countDocuments()) === 0) {
    const photoAlbum = await WebsiteGallery.create({
      title: { km: 'ទិវាវប្បធម៌ខ្មែរ និងកីឡា', en: 'Khmer Cultural Day & Sports Festival' },
      slug: 'khmer-cultural-day-sports',
      type: 'photo',
      coverImage: '/images/gallery-culture.svg',
      status: 'published',
    });
    await WebsiteGalleryItem.insertMany([
      {
        galleryId: photoAlbum._id,
        mediaUrl: '/images/gallery-culture.svg',
        caption: { km: 'សកម្មភាពសិស្សានុសិស្សក្នុងថ្នាក់', en: 'Collaborative classroom learning' },
        order: 1,
      },
      {
        galleryId: photoAlbum._id,
        mediaUrl: '/images/gallery-library.svg',
        caption: { km: 'ការសិក្សានៅបណ្ណាល័យ', en: 'Reading hour in the bilingual library' },
        order: 2,
      },
    ]);

    const videoAlbum = await WebsiteGallery.create({
      title: { km: 'វីដេអូណែនាំសាលារៀន', en: 'Campus Tour & Highlights' },
      slug: 'campus-tour-highlights',
      type: 'video',
      coverImage: '/images/gallery-tour.svg',
      status: 'published',
    });
    await WebsiteGalleryItem.create({
      galleryId: videoAlbum._id,
      videoEmbedUrl: 'https://www.youtube.com/embed/dQw4w9WgXcQ',
      caption: { km: 'ទស្សនាសាលារៀនរបស់យើង', en: 'Virtual Campus Tour 2026' },
      order: 1,
    });
  }

  // 11. Seed Documents
  if ((await WebsiteDocument.countDocuments()) === 0) {
    await WebsiteDocument.insertMany([
      {
        title: { km: 'សៀវភៅណែនាំសិស្ស ឆ្នាំសិក្សា ២០២៦-២០២៧', en: 'Student & Parent Handbook 2026–2027' },
        description: { km: 'បទបញ្ជាផ្ទៃក្នុង និងគោលការណ៍សិក្សា', en: 'Official school policies, dress code, and academic calendar.' },
        category: 'academic',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileSize: 245000,
        status: 'published',
      },
      {
        title: { km: 'ពាក្យសុំចុះឈ្មោះចូលរៀន', en: 'Student Admission Application Form' },
        description: { km: 'ទម្រង់បែបបទចុះឈ្មោះសិស្សថ្មី', en: 'Printable enrollment application form for all grades.' },
        category: 'admissions',
        fileUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileSize: 182000,
        status: 'published',
      },
    ]);
  }

  // 12. Seed Teachers (Public approved vs private) & Private Students
  if ((await TeacherStaff.countDocuments()) === 0) {
    await TeacherStaff.insertMany([
      {
        staffCode: 'TCH-001',
        fullName: { km: 'បណ្ឌិត សុខ មុនី', en: 'Dr. Sok Mony' },
        position: { km: 'នាយកសាលា', en: 'School Principal' },
        department: 'leadership',
        bio: { km: 'បទពិសោធន៍គ្រប់គ្រងអប់រំជាង ២០ ឆ្នាំ។', en: '20+ years in K–12 educational leadership in Cambodia.' },
        qualifications: { km: 'បណ្ឌិតផ្នែកគ្រប់គ្រងអប់រំ', en: 'Ph.D. in Educational Leadership' },
        photoUrl: '/images/teacher-principal.svg',
        email: 'principal@cambodiaschool.edu.kh',
        phone: '+855 12 111 222',
        salaryUsd: 2500,
        isPublicApproved: true,
        displayOrder: 1,
      },
      {
        staffCode: 'TCH-002',
        fullName: { km: 'កញ្ញា ចាន់ រស្មី', en: 'Ms. Chan Reaksmey' },
        position: { km: 'ប្រធានផ្នែកបឋមសិក្សា', en: 'Head of Primary School' },
        department: 'primary',
        bio: { km: 'ជំនាញបង្រៀនភាសាអង់គ្លេស និងកម្មវិធីបឋម។', en: 'Specializes in bilingual primary literacy and curriculum design.' },
        qualifications: { km: 'អនុបណ្ឌិតផ្នែកអប់រំ', en: 'M.Ed. in Curriculum & Instruction' },
        photoUrl: '/images/teacher-primary.svg',
        email: 'reaksmey@cambodiaschool.edu.kh',
        phone: '+855 12 333 444',
        salaryUsd: 1400,
        isPublicApproved: true,
        displayOrder: 2,
      },
      {
        staffCode: 'TCH-003',
        fullName: { km: 'លោក វិសាល តេង', en: 'Mr. Visal Teng' },
        position: { km: 'គ្រូបង្រៀនវិទ្យាសាស្ត្រ និងរ៉ូបូត', en: 'Senior STEM & Robotics Teacher' },
        department: 'high_school',
        bio: { km: 'ដឹកនាំក្រុមសិស្សប្រកួតវិទ្យាសាស្ត្រថ្នាក់ជាតិ។', en: 'Mentors national robotics and mathematics olympiad teams.' },
        qualifications: { km: 'បរិញ្ញាបត្រជាន់ខ្ពស់វិទ្យាសាស្ត្រកុំព្យូទ័រ', en: 'M.Sc. in Computer Science' },
        photoUrl: '/images/teacher-stem.svg',
        email: 'visal@cambodiaschool.edu.kh',
        phone: '+855 12 555 666',
        salaryUsd: 1300,
        isPublicApproved: true,
        displayOrder: 3,
      },
      {
        staffCode: 'STF-004',
        fullName: { km: 'បុគ្គលិកផ្ទៃក្នុង', en: 'Internal Payroll Officer (Not Public)' },
        position: { km: 'គណនេយ្យករ', en: 'Finance Officer' },
        department: 'administration',
        email: 'finance@cambodiaschool.edu.kh',
        phone: '+855 12 999 000',
        salaryUsd: 1100,
        isPublicApproved: false,
        displayOrder: 99,
      },
    ]);
  }

  if ((await Student.countDocuments()) === 0) {
    await Student.insertMany([
      {
        studentCode: 'STU-2026-001',
        fullNameKm: 'សុខា ដារ៉ា',
        fullNameEn: 'Sokha Dara',
        gender: 'male',
        gradeLevel: 'Grade 6A',
        guardianName: 'Sokha Vann',
        guardianPhone: '+855 17 222 333',
        tuitionStatus: 'paid',
      },
      {
        studentCode: 'STU-2026-002',
        fullNameKm: 'លីណា ពេជ្រ',
        fullNameEn: 'Lina Pich',
        gender: 'female',
        gradeLevel: 'Grade 10B',
        guardianName: 'Pich Sophea',
        guardianPhone: '+855 17 444 555',
        tuitionStatus: 'partial',
      },
    ]);
  }

  // Repair legacy external Unsplash seed URLs & ensure RoboTech logo is set
  await Promise.all([
    WebsiteSettings.updateMany(
      { key: 'default', $or: [{ logoUrl: '' }, { logoUrl: { $exists: false } }] },
      { logoUrl: '/images/school-logo.jpg' }
    ),
    WebsiteBanner.updateMany({ imageUrl: /^https:\/\/images\.unsplash\.com/ }, { imageUrl: '/images/banner-campus.svg' }),
    WebsiteContent.updateMany({ slug: 'grade-12-national-math-olympiad-gold', featuredImage: /^https:\/\/images\.unsplash\.com/ }, { featuredImage: '/images/news-olympiad.svg' }),
    WebsiteContent.updateMany({ slug: 'new-academic-year-orientation-schedule', featuredImage: /^https:\/\/images\.unsplash\.com/ }, { featuredImage: '/images/news-orientation.svg' }),
    WebsiteEvent.updateMany({ coverImage: /^https:\/\/images\.unsplash\.com/ }, { coverImage: '/images/event-stem.svg' }),
    WebsiteGallery.updateMany({ type: 'photo', coverImage: /^https:\/\/images\.unsplash\.com/ }, { coverImage: '/images/gallery-culture.svg' }),
    WebsiteGallery.updateMany({ type: 'video', coverImage: /^https:\/\/images\.unsplash\.com/ }, { coverImage: '/images/gallery-tour.svg' }),
    WebsiteGalleryItem.updateMany({ mediaUrl: /^https:\/\/images\.unsplash\.com/ }, { mediaUrl: '/images/gallery-library.svg' }),
    TeacherStaff.updateMany({ staffCode: 'TCH-001', photoUrl: /^https:\/\/images\.unsplash\.com/ }, { photoUrl: '/images/teacher-principal.svg' }),
    TeacherStaff.updateMany({ staffCode: 'TCH-002', photoUrl: /^https:\/\/images\.unsplash\.com/ }, { photoUrl: '/images/teacher-primary.svg' }),
    TeacherStaff.updateMany({ staffCode: 'TCH-003', photoUrl: /^https:\/\/images\.unsplash\.com/ }, { photoUrl: '/images/teacher-stem.svg' }),
  ]);
}
