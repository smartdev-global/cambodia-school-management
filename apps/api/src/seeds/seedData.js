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
  CareerJob,
  CareerApplication,
  AcademicYear,
  StudyShift,
  GradeLevel,
  Subject,
  Classroom,
  SchoolBranch,
  Promotion,
  FinanceTransaction,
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
      CareerJob.deleteMany({}),
      CareerApplication.deleteMany({}),
    ]);
  }

  // 1. Seed Roles (and sync new default permissions to existing system roles)
  const roleMap = {};
  for (const r of DEFAULT_ROLES) {
    let role = await Role.findOne({ slug: r.slug });
    if (!role) {
      role = await Role.create(r);
    } else if (role.isSystem) {
      const missing = r.permissions.filter((p) => !role.permissions.includes(p));
      if (missing.length > 0) {
        role.permissions = [...role.permissions, ...missing];
        await role.save();
      }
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

  // Ensure Careers menu item exists in header between Campus Life and Contact
  const existingCareersMenu = await WebsiteMenu.findOne({ location: 'header', url: '/careers', deletedAt: null });
  if (!existingCareersMenu) {
    await WebsiteMenu.updateOne(
      { location: 'header', url: '/contact', deletedAt: null, order: 6 },
      { $set: { order: 7 } }
    );
    await WebsiteMenu.create({
      label: { km: 'ឱកាសការងារ', en: 'Careers' },
      location: 'header',
      linkType: 'custom',
      url: '/careers',
      order: 6,
      status: 'published',
    });
  }

  // Seed sample Tech Teacher Career Jobs
  if ((await CareerJob.countDocuments({ deletedAt: null })) === 0) {
    await CareerJob.insertMany([
      {
        title: { en: 'Robotics & Arduino Instructor', km: 'គ្រូបង្រៀនរ៉ូបូត និង Arduino' },
        slug: 'robotics-arduino-instructor',
        department: 'stem_robotics',
        employmentType: 'full_time',
        experienceLevel: 'mid',
        location: { en: 'Siem Reap Campus', km: 'សាខាសៀមរាប' },
        salaryRange: '$700 - $1,200 / month',
        summary: {
          en: 'Lead hands-on robotics, electronics, and Arduino prototyping classes for primary and secondary students.',
          km: 'ដឹកនាំការបង្រៀនរ៉ូបូត អេឡិចត្រូនិច និង Arduino ដោយអនុវត្តផ្ទាល់សម្រាប់សិស្សបឋម និងមធ្យមសិក្សា។',
        },
        description: {
          en: '<p>We are seeking a passionate Robotics &amp; Arduino Instructor to mentor students in STEM labs and prepare teams for national and international robotics competitions.</p>',
          km: '<p>យើងកំពុងស្វែងរកគ្រូបង្រៀនរ៉ូបូត និង Arduino ដែលមានចំណង់ចំណូលចិត្តក្នុងការបង្រៀនសិស្សក្នុងមន្ទីរពិសោធន៍ STEM និងដឹកនាំក្រុមប្រកួតថ្នាក់ជាតិ និងអន្តរជាតិ។</p>',
        },
        requirements: {
          en: '<ul><li>Bachelor in Computer Science, Mechatronics, or Electrical Engineering</li><li>Experience with Arduino, C/C++, sensors, and robotics kits</li><li>Good English and Khmer communication skills</li></ul>',
          km: '<ul><li>បរិញ្ញាបត្រផ្នែកវិទ្យាសាស្ត្រកុំព្យូទ័រ មេកាត្រូនិច ឬវិស្វកម្មអគ្គិសនី</li><li>មានបទពិសោធន៍ជាមួយ Arduino, C/C++ និងឧបករណ៍រ៉ូបូត</li><li>អាចប្រើប្រាស់ភាសាអង់គ្លេស និងខ្មែរបានល្អ</li></ul>',
        },
        techStack: ['Arduino', 'Robotics', 'C++', 'IoT', '3D Printing'],
        openings: 2,
        isFeatured: true,
        status: 'published',
        publishedAt: new Date(),
      },
      {
        title: { en: 'Python & AI Coding Teacher', km: 'គ្រូបង្រៀន Python និង AI' },
        slug: 'python-ai-coding-teacher',
        department: 'coding_ai',
        employmentType: 'full_time',
        experienceLevel: 'mid',
        location: { en: 'Siem Reap Campus / Hybrid', km: 'សាខាសៀមរាប / Hybrid' },
        salaryRange: '$800 - $1,400 / month',
        summary: {
          en: 'Teach Python programming, logic, data fundamentals, and introductory AI projects to Grades 6–12.',
          km: 'បង្រៀនការសរសេរកម្មវិធី Python មូលដ្ឋានទិន្នន័យ និងគម្រោង AI សម្រាប់សិស្សថ្នាក់ទី៦ ដល់ទី១២។',
        },
        description: {
          en: '<p>Join our Coding &amp; AI faculty to inspire the next generation of Cambodian software builders and AI innovators.</p>',
          km: '<p>ចូលរួមជាមួយក្រុមគ្រូបច្ចេកវិទ្យារបស់យើង ដើម្បីបណ្តុះបណ្តាលយុវជនកម្ពុជាជំនាន់ថ្មីក្នុងវិស័យសរសេរកម្មវិធី និង AI។</p>',
        },
        requirements: {
          en: '<ul><li>Strong proficiency in Python and introductory Machine Learning / AI tools</li><li>Prior teaching or mentoring experience is a plus</li></ul>',
          km: '<ul><li>មានជំនាញច្បាស់លាស់ក្នុង Python និង AI</li><li>មានបទពិសោធន៍បង្រៀនកាន់តែប្រសើរ</li></ul>',
        },
        techStack: ['Python', 'AI', 'Scratch', 'Git'],
        openings: 1,
        isFeatured: true,
        status: 'published',
        publishedAt: new Date(),
      },
      {
        title: { en: 'ICT & Web Development Teacher', km: 'គ្រូបង្រៀន ICT និង Web Development' },
        slug: 'ict-web-development-teacher',
        department: 'ict',
        employmentType: 'part_time',
        experienceLevel: 'entry',
        location: { en: 'Siem Reap Campus', km: 'សាខាសៀមរាប' },
        salaryRange: '$500 - $850 / month',
        summary: {
          en: 'Guide students through HTML, CSS, JavaScript, digital literacy, and safe internet practices.',
          km: 'បង្រៀនសិស្សអំពី HTML, CSS, JavaScript និងជំនាញឌីជីថលប្រចាំថ្ងៃ។',
        },
        description: {
          en: '<p>Help students build real websites and master essential digital skills.</p>',
          km: '<p>ជួយសិស្សបង្កើតគេហទំព័រពិតប្រាកដ និងពង្រឹងជំនាញឌីជីថល។</p>',
        },
        requirements: {
          en: '<ul><li>Solid knowledge of HTML, CSS, JavaScript</li><li>Patient, student-centered teaching mindset</li></ul>',
          km: '<ul><li>ចេះ HTML, CSS, JavaScript ច្បាស់លាស់</li><li>មានភាពអត់ធ្មត់ និងស្រឡាញ់ការបង្រៀន</li></ul>',
        },
        techStack: ['HTML/CSS', 'JavaScript', 'React', 'Digital Literacy'],
        openings: 1,
        isFeatured: false,
        status: 'published',
        publishedAt: new Date(),
      },
    ]);
  }

  // Academic Structure Master Data (idempotent upsert by code)
  await seedAcademicMasterData();
  await seedSchoolOperationsData();
}

export async function seedSchoolOperationsData() {
  const firstTeacher = await TeacherStaff.findOne({ deletedAt: null, isActive: true }).lean();
  const branchDefs = [
    {
      code: 'PP-MAIN',
      name: { en: 'Phnom Penh Main Campus', km: 'សាខាភ្នំពេញ (កណ្តាល)' },
      phone: '012 345 678',
      email: 'phnompenh@smartedu.edu.kh',
      address: { en: 'Street 271, Khan Toul Kork, Phnom Penh', km: 'ផ្លូវ ២៧១ ខណ្ឌទួលគោក រាជធានីភ្នំពេញ' },
      managerId: firstTeacher?._id || null,
      isMain: true,
      isActive: true,
    },
    {
      code: 'SR-TECH',
      name: { en: 'Siem Reap Tech Campus', km: 'សាខាសៀមរាប (បច្ចេកវិទ្យា)' },
      phone: '092 555 888',
      email: 'siemreap@smartedu.edu.kh',
      address: { en: 'National Road 6, Siem Reap City', km: 'ផ្លូវជាតិលេខ ៦ ក្រុងសៀមរាប' },
      managerId: firstTeacher?._id || null,
      isMain: false,
      isActive: true,
    },
  ];
  for (const b of branchDefs) {
    await SchoolBranch.updateOne({ code: b.code }, { $setOnInsert: b }, { upsert: true });
  }

  const promoDefs = [
    {
      code: 'EARLY2027',
      name: { en: 'Early Bird Enrollment 2027', km: 'បញ្ចុះតម្លៃចុះឈ្មោះមុនឆ្នាំ ២០២៧' },
      description: { en: '10% tuition discount for early enrollment.', km: 'បញ្ចុះតម្លៃសិក្សា ១០% សម្រាប់ការចុះឈ្មោះមុនកាលកំណត់។' },
      discountType: 'percentage',
      discountValue: 10,
      maxDiscountUsd: 200,
      startDate: new Date('2026-01-01'),
      endDate: new Date('2027-06-30'),
      usageLimit: 100,
      isActive: true,
    },
    {
      code: 'SIBLING50',
      name: { en: 'Sibling Discount', km: 'បញ្ចុះតម្លៃបងប្អូន' },
      description: { en: '$50 off tuition for each additional sibling.', km: 'បញ្ចុះតម្លៃ ៥០ ដុល្លារ សម្រាប់សិស្សជាបងប្អូន។' },
      discountType: 'fixed_usd',
      discountValue: 50,
      maxDiscountUsd: 0,
      usageLimit: 0,
      isActive: true,
    },
  ];
  for (const p of promoDefs) {
    await Promotion.updateOne({ code: p.code }, { $setOnInsert: p }, { upsert: true });
  }

  // Sample Income & Expense entries (idempotent by transactionCode)
  const mainBranch = await SchoolBranch.findOne({ isMain: true, deletedAt: null }).lean();
  const ym = new Date().toISOString().slice(0, 7);
  const txDefs = [
    { transactionCode: 'TX-SEED-001', type: 'income', category: 'tuition', title: 'Term 1 Tuition Payment', amountUsd: 1200, paymentMethod: 'aba_bank', transactionDate: `${ym}-05`, branchId: mainBranch?._id || null, status: 'completed' },
    { transactionCode: 'TX-SEED-002', type: 'income', category: 'materials_kits', title: 'Robotics Starter Kits (4 sets)', amountUsd: 320, paymentMethod: 'bakong_khqr', transactionDate: `${ym}-08`, branchId: mainBranch?._id || null, status: 'completed' },
    { transactionCode: 'TX-SEED-003', type: 'expense', category: 'salary', title: 'Monthly Staff Payroll', amountUsd: 850, paymentMethod: 'aba_bank', transactionDate: `${ym}-10`, branchId: mainBranch?._id || null, status: 'completed' },
    { transactionCode: 'TX-SEED-004', type: 'expense', category: 'utilities', title: 'Electricity & Fiber Internet', amountUsd: 145, paymentMethod: 'wing', transactionDate: `${ym}-11`, branchId: mainBranch?._id || null, status: 'completed' },
  ];
  for (const tx of txDefs) {
    await FinanceTransaction.updateOne({ transactionCode: tx.transactionCode }, { $setOnInsert: tx }, { upsert: true });
  }
}

export async function seedAcademicMasterData() {
  const yearDefs = [
    {
      code: '2025-2026',
      name: { en: 'Academic Year 2025–2026', km: 'ឆ្នាំសិក្សា ២០២៥–២០២៦' },
      startDate: new Date('2025-11-01'),
      endDate: new Date('2026-08-31'),
      status: 'completed',
      isCurrent: false,
      isActive: true,
    },
    {
      code: '2026-2027',
      name: { en: 'Academic Year 2026–2027', km: 'ឆ្នាំសិក្សា ២០២៦–២០២៧' },
      startDate: new Date('2026-11-01'),
      endDate: new Date('2027-08-31'),
      status: 'active',
      isCurrent: true,
      isActive: true,
    },
  ];
  for (const y of yearDefs) {
    await AcademicYear.updateOne({ code: y.code }, { $setOnInsert: y }, { upsert: true });
  }
  const currentYear = await AcademicYear.findOne({ code: '2026-2027', deletedAt: null }).lean();

  const shiftDefs = [
    { code: 'morning', name: { en: 'Morning Shift', km: 'វេនព្រឹក' }, startTime: '07:30', endTime: '11:30', order: 1, isActive: true },
    { code: 'afternoon', name: { en: 'Afternoon Shift', km: 'វេនរសៀល' }, startTime: '13:00', endTime: '17:00', order: 2, isActive: true },
    { code: 'full_day', name: { en: 'Full Day', km: 'ពេញមួយថ្ងៃ' }, startTime: '07:30', endTime: '16:30', order: 3, isActive: true },
    { code: 'weekend', name: { en: 'Weekend Tech', km: 'ចុងសប្តាហ៍' }, startTime: '08:00', endTime: '11:30', order: 4, isActive: true },
  ];
  for (const s of shiftDefs) {
    await StudyShift.updateOne({ code: s.code }, { $setOnInsert: s }, { upsert: true });
  }
  const shifts = await StudyShift.find({ deletedAt: null }).lean();
  const shiftMap = new Map(shifts.map((s) => [s.code, s._id]));

  const gradeDefs = [
    { code: 'K1', name: { en: 'Kindergarten 1', km: 'មត្តេយ្យ កម្រិត ១' }, stage: 'kindergarten', order: 1, defaultTuitionFeeUsd: 800 },
    { code: 'K2', name: { en: 'Kindergarten 2', km: 'មត្តេយ្យ កម្រិត ២' }, stage: 'kindergarten', order: 2, defaultTuitionFeeUsd: 850 },
    { code: 'K3', name: { en: 'Kindergarten 3', km: 'មត្តេយ្យ កម្រិត ៣' }, stage: 'kindergarten', order: 3, defaultTuitionFeeUsd: 900 },
    { code: 'G1', name: { en: 'Grade 1', km: 'ថ្នាក់ទី ១' }, stage: 'primary', order: 4, defaultTuitionFeeUsd: 1000 },
    { code: 'G2', name: { en: 'Grade 2', km: 'ថ្នាក់ទី ២' }, stage: 'primary', order: 5, defaultTuitionFeeUsd: 1050 },
    { code: 'G3', name: { en: 'Grade 3', km: 'ថ្នាក់ទី ៣' }, stage: 'primary', order: 6, defaultTuitionFeeUsd: 1100 },
    { code: 'G4', name: { en: 'Grade 4', km: 'ថ្នាក់ទី ៤' }, stage: 'primary', order: 7, defaultTuitionFeeUsd: 1150 },
    { code: 'G5', name: { en: 'Grade 5', km: 'ថ្នាក់ទី ៥' }, stage: 'primary', order: 8, defaultTuitionFeeUsd: 1200 },
    { code: 'G6', name: { en: 'Grade 6', km: 'ថ្នាក់ទី ៦' }, stage: 'primary', order: 9, defaultTuitionFeeUsd: 1250 },
    { code: 'G7', name: { en: 'Grade 7', km: 'ថ្នាក់ទី ៧' }, stage: 'secondary', order: 10, defaultTuitionFeeUsd: 1350 },
    { code: 'G8', name: { en: 'Grade 8', km: 'ថ្នាក់ទី ៨' }, stage: 'secondary', order: 11, defaultTuitionFeeUsd: 1400 },
    { code: 'G9', name: { en: 'Grade 9', km: 'ថ្នាក់ទី ៩' }, stage: 'secondary', order: 12, defaultTuitionFeeUsd: 1450 },
    { code: 'G10', name: { en: 'Grade 10', km: 'ថ្នាក់ទី ១០' }, stage: 'high_school', order: 13, defaultTuitionFeeUsd: 1550 },
    { code: 'G11', name: { en: 'Grade 11', km: 'ថ្នាក់ទី ១១' }, stage: 'high_school', order: 14, defaultTuitionFeeUsd: 1600 },
    { code: 'G12', name: { en: 'Grade 12', km: 'ថ្នាក់ទី ១២' }, stage: 'high_school', order: 15, defaultTuitionFeeUsd: 1700 },
  ];
  for (const g of gradeDefs) {
    await GradeLevel.updateOne({ code: g.code }, { $setOnInsert: { ...g, isActive: true } }, { upsert: true });
  }
  const grades = await GradeLevel.find({ deletedAt: null }).lean();
  const gradeMap = new Map(grades.map((g) => [g.code, g._id]));
  const primaryIds = ['G1', 'G2', 'G3', 'G4', 'G5', 'G6'].map((c) => gradeMap.get(c)).filter(Boolean);
  const secondaryIds = ['G7', 'G8', 'G9', 'G10', 'G11', 'G12'].map((c) => gradeMap.get(c)).filter(Boolean);

  const firstTeacher = await TeacherStaff.findOne({ deletedAt: null, isActive: true }).lean();

  const subjectDefs = [
    { code: 'KHM-01', name: { en: 'Khmer Language', km: 'ភាសាខ្មែរ' }, type: 'language', hoursPerWeek: 6, gradeIds: [...primaryIds, ...secondaryIds] },
    { code: 'ENG-01', name: { en: 'English Communication', km: 'ភាសាអង់គ្លេស' }, type: 'language', hoursPerWeek: 5, gradeIds: [...primaryIds, ...secondaryIds] },
    { code: 'MATH-01', name: { en: 'Mathematics', km: 'គណិតវិទ្យា' }, type: 'core', hoursPerWeek: 6, gradeIds: [...primaryIds, ...secondaryIds] },
    { code: 'SCI-01', name: { en: 'General Science', km: 'វិទ្យាសាស្ត្រ' }, type: 'core', hoursPerWeek: 4, gradeIds: [...primaryIds, ...secondaryIds] },
    { code: 'ROB-101', name: { en: 'Robotics Foundation', km: 'មូលដ្ឋានគ្រឹះរ៉ូបូត' }, type: 'tech_course', hoursPerWeek: 3, gradeIds: primaryIds },
    { code: 'AI-101', name: { en: 'AI & Python Programming', km: 'បញ្ញាសិប្បនិម្មិត និង Python' }, type: 'tech_course', hoursPerWeek: 4, gradeIds: secondaryIds },
    { code: 'WEB-101', name: { en: 'Web Design & Digital Literacy', km: 'រចនាគេហទំព័រ និងឌីជីថល' }, type: 'tech_course', hoursPerWeek: 3, gradeIds: secondaryIds },
    { code: 'STEM-01', name: { en: 'STEM Innovation Lab', km: 'មន្ទីរពិសោធន៍ STEM' }, type: 'elective', hoursPerWeek: 2, gradeIds: [...primaryIds, ...secondaryIds] },
  ];
  for (const subj of subjectDefs) {
    await Subject.updateOne(
      { code: subj.code },
      { $setOnInsert: { ...subj, defaultTeacherId: firstTeacher?._id || null, isActive: true } },
      { upsert: true }
    );
  }

  const roomDefs = [
    { code: 'RM-101', name: { en: 'Room 101', km: 'បន្ទប់ ១០១' }, roomNumber: '101', building: 'Main Building', floor: '1', capacity: 30, roomType: 'standard', gradeCode: 'G1', shiftCode: 'full_day' },
    { code: 'RM-102', name: { en: 'Room 102', km: 'បន្ទប់ ១០២' }, roomNumber: '102', building: 'Main Building', floor: '1', capacity: 30, roomType: 'standard', gradeCode: 'G2', shiftCode: 'morning' },
    { code: 'RM-201', name: { en: 'Room 201', km: 'បន្ទប់ ២០១' }, roomNumber: '201', building: 'Main Building', floor: '2', capacity: 28, roomType: 'standard', gradeCode: 'G7', shiftCode: 'full_day' },
    { code: 'LAB-ROB-1', name: { en: 'Robotics Lab 1', km: 'មន្ទីរពិសោធន៍រ៉ូបូត ១' }, roomNumber: 'L1', building: 'STEM Wing', floor: '1', capacity: 24, roomType: 'robotics_lab', gradeCode: 'G5', shiftCode: 'afternoon' },
    { code: 'LAB-AI-1', name: { en: 'AI & Computer Lab 1', km: 'មន្ទីរពិសោធន៍ AI និងកុំព្យូទ័រ ១' }, roomNumber: 'L2', building: 'STEM Wing', floor: '2', capacity: 25, roomType: 'computer_lab', gradeCode: 'G10', shiftCode: 'weekend' },
  ];
  for (const r of roomDefs) {
    const { gradeCode, shiftCode, ...rest } = r;
    await Classroom.updateOne(
      { code: rest.code },
      {
        $setOnInsert: {
          ...rest,
          academicYearId: currentYear?._id || null,
          gradeId: gradeMap.get(gradeCode) || null,
          shiftId: shiftMap.get(shiftCode) || null,
          homeroomTeacherId: firstTeacher?._id || null,
          isActive: true,
        },
      },
      { upsert: true }
    );
  }
}
