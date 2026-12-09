import bcrypt from 'bcryptjs';
import { DEFAULT_ROLES } from '../config/permissions.js';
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
    const pagesData = [
      {
        slug: 'about',
        template: 'about',
        title: { km: 'អំពីសាលារៀន', en: 'About Us' },
        excerpt: {
          km: 'ស្វែងយល់ពីប្រវត្តិ និងសមិទ្ធផលរបស់សាលារៀនយើង។',
          en: 'Discover our heritage, accreditation, and commitment to holistic student growth.',
        },
        content: {
          km: '<p>សាលារៀនអន្តរជាតិ ព្រះនរោត្តម កម្ពុជា ត្រូវបានបង្កើតឡើងដើម្បីផ្តល់ការអប់រំប្រកបដោយគុណភាពខ្ពស់ រួមបញ្ចូលកម្មវិធីជាតិក្រសួងអប់រំ យុវជន និងកីឡា និងកម្មវិធីអន្តរជាតិ។</p>',
          en: '<p>Founded in Phnom Penh, Preah Norodom Cambodia International School blends the Cambodian National Curriculum (MoEYS) with modern STEM, English, and global citizenship programs.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'mission-vision',
        template: 'mission_vision',
        title: { km: 'បេសកកម្ម និងចក្ខុវិស័យ', en: 'Mission & Vision' },
        excerpt: {
          km: 'គោលដៅ និងតម្លៃស្នូលរបស់សាលារៀន។',
          en: 'Our guiding purpose, vision for Cambodian youth, and core values.',
        },
        content: {
          km: '<h3>ចក្ខុវិស័យ</h3><p>ក្លាយជាគ្រឹះស្ថានអប់រំឈានមុខគេនៅកម្ពុជា ដែលបណ្តុះបណ្តាលសិស្សានុសិស្សឱ្យមានសមត្ថភាពខ្ពស់ និងសីលធម៌ល្អ។</p><h3>បេសកកម្ម</h3><p>ផ្តល់បរិយាកាសសិក្សាប្រកបដោយសុវត្ថិភាព ភាពច្នៃប្រឌិត និងបច្ចេកវិទ្យាទំនើប។</p>',
          en: '<h3>Our Vision</h3><p>To be Cambodia’s premier bilingual school nurturing ethical, innovative, and globally competitive leaders.</p><h3>Our Mission</h3><p>To provide a safe, student-centered learning environment combining academic rigor with character development.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'principal-message',
        template: 'principal_message',
        title: { km: 'សារស្វាគមន៍របស់នាយកសាលា', en: "Principal's Message" },
        excerpt: {
          km: 'សារស្វាគមន៍ដល់មាតាបិតា និងសិស្សានុសិស្ស។',
          en: 'A warm welcome from our School Principal to parents, students, and partners.',
        },
        content: {
          km: '<p>សួស្តីមាតាបិតា អាណាព្យាបាល និងសិស្សានុសិស្សជាទីស្រឡាញ់! យើងខ្ញុំមានមោទនភាពក្នុងការចូលរួមកសាងអនាគតកូនៗរបស់លោកអ្នក។</p>',
          en: '<p>Dear Parents, Guardians, and Students, welcome to a new academic year of curiosity, discipline, and achievement. Together with our dedicated faculty, we empower every learner to thrive.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'programs',
        template: 'program',
        title: { km: 'កម្មវិធីសិក្សា', en: 'Academic Programs' },
        excerpt: {
          km: 'កម្មវិធីសិក្សាពីថ្នាក់មត្តេយ្យដល់វិទ្យាល័យ។',
          en: 'Comprehensive K-12 bilingual pathways aligned with MoEYS and international standards.',
        },
        content: {
          km: '<p>យើងខ្ញុំផ្តល់ជូននូវកម្មវិធីសិក្សាចំនួន ៤ កម្រិត៖ មត្តេយ្យសិក្សា បឋមសិក្សា អនុវិទ្យាល័យ និងវិទ្យាល័យ។</p>',
          en: '<p>Our school offers four structured academic divisions: Kindergarten, Primary School, Secondary School, and High School.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'programs-kindergarten',
        template: 'program',
        title: { km: 'មត្តេយ្យសិក្សា', en: 'Kindergarten' },
        excerpt: {
          km: 'ការអប់រំកុមារតូចអាយុ ៣ ដល់ ៥ ឆ្នាំ។',
          en: 'Play-based bilingual early childhood foundation for ages 3–5.',
        },
        content: {
          km: '<p>កម្មវិធីមត្តេយ្យសិក្សាផ្តោតលើការអភិវឌ្ឍភាសាខ្មែរ អង់គ្លេស សិល្បៈ និងជំនាញសង្គម។</p>',
          en: '<p>Our Kindergarten nurtures curiosity through sensory play, early Khmer & English literacy, numeracy, music, and social-emotional growth.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'programs-primary',
        template: 'program',
        title: { km: 'បឋមសិក្សា', en: 'Primary School' },
        excerpt: {
          km: 'ថ្នាក់ទី ១ ដល់ ទី ៦។',
          en: 'Strong literacy, mathematics, science, and character building for Grades 1–6.',
        },
        content: {
          km: '<p>កម្មវិធីបឋមសិក្សាបង្រៀនដោយគ្រូមានបទពិសោធន៍ ទាំងភាសាខ្មែរ និងអង់គ្លេស។</p>',
          en: '<p>Primary students build strong foundations in Khmer, English, Mathematics, Science, ICT, and Khmer culture.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'programs-secondary',
        template: 'program',
        title: { km: 'អនុវិទ្យាល័យ', en: 'Secondary School' },
        excerpt: {
          km: 'ថ្នាក់ទី ៧ ដល់ ទី ៩។',
          en: 'Critical thinking, STEM labs, and national exam preparation for Grades 7–9.',
        },
        content: {
          km: '<p>អនុវិទ្យាល័យផ្តោតលើវិទ្យាសាស្ត្រ គណិតវិទ្យា បច្ចេកវិទ្យា និងការត្រៀមប្រឡងឌីប្លូម។</p>',
          en: '<p>Lower Secondary emphasizes analytical reasoning, laboratory science, coding, and Grade 9 National Diploma readiness.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'programs-high-school',
        template: 'program',
        title: { km: 'វិទ្យាល័យ', en: 'High School' },
        excerpt: {
          km: 'ថ្នាក់ទី ១០ ដល់ ទី ១២។',
          en: 'University preparation, BacII excellence, and career counseling for Grades 10–12.',
        },
        content: {
          km: '<p>វិទ្យាល័យត្រៀមសិស្សសម្រាប់ការប្រឡងបាក់ឌុប និងអាហារូបករណ៍សាកលវិទ្យាល័យ។</p>',
          en: '<p>Upper Secondary prepares students for BacII national examinations, IELTS/TOEFL, and university scholarships worldwide.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'admissions',
        template: 'admissions',
        title: { km: 'ការចុះឈ្មោះចូលរៀន', en: 'Admissions' },
        excerpt: {
          km: 'នីតិវិធីចុះឈ្មោះ និងកាលបរិច្ឆេទទទួលសិស្សថ្មី។',
          en: 'Simple 4-step enrollment process for new students across all grade levels.',
        },
        content: {
          km: '<p>ការទទួលពាក្យចូលរៀនបើកជារៀងរាល់ថ្ងៃ។ សូមបំពេញទម្រង់ខាងក្រោម ឬអញ្ជើញមកកាន់ការិយាល័យចុះឈ្មោះ។</p>',
          en: '<p>Admissions are open year-round. Submit an online inquiry below or visit our Admissions Office for a campus tour and placement assessment.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'tuition-fees',
        template: 'tuition_fees',
        title: { km: 'តម្លៃសិក្សា និងថ្លៃសេវា', en: 'Tuition & Fees' },
        excerpt: {
          km: 'ព័ត៌មានលម្អិតអំពីតម្លៃសិក្សាប្រចាំឆ្នាំ។',
          en: 'Transparent annual & semester tuition schedule with sibling discounts.',
        },
        content: {
          km: '<ul><li>មត្តេយ្យសិក្សា៖ $1,400 / ឆ្នាំ</li><li>បឋមសិក្សា៖ $1,800 / ឆ្នាំ</li><li>អនុវិទ្យាល័យ៖ $2,200 / ឆ្នាំ</li><li>វិទ្យាល័យ៖ $2,600 / ឆ្នាំ</li></ul>',
          en: '<ul><li>Kindergarten: $1,400 / year</li><li>Primary School (Grades 1–6): $1,800 / year</li><li>Secondary School (Grades 7–9): $2,200 / year</li><li>High School (Grades 10–12): $2,600 / year</li></ul><p>10% sibling discount available for families enrolling two or more children.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'facilities',
        template: 'facilities',
        title: { km: 'សម្ភារៈបរិក្ខារសាលា', en: 'School Facilities' },
        excerpt: {
          km: 'បន្ទប់រៀនទំនើប បណ្ណាល័យ បន្ទប់ពិសោធន៍ និងទីធ្លាកីឡា។',
          en: 'Modern smart classrooms, STEM labs, bilingual library, and sports complex.',
        },
        content: {
          km: '<p>សាលារៀនមានបំពាក់ម៉ាស៊ីនត្រជាក់គ្រប់បន្ទប់ បន្ទប់កុំព្យូទ័រ បន្ទប់វិទ្យាសាស្ត្រ បណ្ណាល័យ និងទីលានបាល់ទាត់។</p>',
          en: '<p>Our campus features air-conditioned smart classrooms, dedicated ICT & Science laboratories, a 10,000-volume bilingual library, infirmary, and covered sports courts.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'faq',
        template: 'faq',
        title: { km: 'សំណួរដែលសួរញឹកញាប់', en: 'Frequently Asked Questions' },
        excerpt: {
          km: 'ចម្លើយចំពោះសំណួរទូទៅរបស់មាតាបិតា។',
          en: 'Answers to common questions about curriculum, transport, meals, and uniforms.',
        },
        content: {
          km: '<h4>តើសាលាមានសេវាកម្មឡានដឹកសិស្សទេ?</h4><p>បាទ/ចាស សាលាមានសេវាឡានដឹកសិស្សប្រកបដោយសុវត្ថិភាពទូទាំងរាជធានីភ្នំពេញ។</p>',
          en: '<h4>Does the school provide bus transportation?</h4><p>Yes, safe GPS-tracked school buses cover major districts across Phnom Penh.</p><h4>What curriculum is taught?</h4><p>We integrate the MoEYS National Curriculum with Cambridge-aligned English and STEM.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
      {
        slug: 'contact',
        template: 'contact',
        title: { km: 'ទំនាក់ទំនងមកយើងខ្ញុំ', en: 'Contact Us' },
        excerpt: {
          km: 'អាសយដ្ឋាន លេខទូរស័ព្ទ និងទម្រង់ផ្ញើសារ។',
          en: 'Reach our admissions and administration teams in Phnom Penh.',
        },
        content: {
          km: '<p>សូមទាក់ទងមកយើងខ្ញុំតាមរយៈទូរស័ព្ទ ឬផ្ញើសារតាមទម្រង់ខាងក្រោម។</p>',
          en: '<p>Have questions or want to schedule a campus visit? Send us a message using the form below.</p>',
        },
        status: 'published',
        publishedAt: now,
      },
    ];

    await WebsitePage.insertMany(
      pagesData.map((p) => ({ ...p, createdBy: adminUser._id }))
    );
  }

  // 5. Seed Menus
  if ((await WebsiteMenu.countDocuments()) === 0) {
    const home = await WebsiteMenu.create({
      label: { km: 'ទំព័រដើម', en: 'Home' },
      location: 'header',
      linkType: 'custom',
      url: '/',
      order: 1,
      status: 'published',
    });

    const aboutParent = await WebsiteMenu.create({
      label: { km: 'អំពីសាលា', en: 'About' },
      location: 'header',
      linkType: 'custom',
      url: '/about',
      order: 2,
      status: 'published',
    });

    await WebsiteMenu.insertMany([
      { label: { km: 'អំពីសាលារៀន', en: 'About Us' }, location: 'header', parentId: aboutParent._id, linkType: 'custom', url: '/about', order: 1, status: 'published' },
      { label: { km: 'បេសកកម្ម និងចក្ខុវិស័យ', en: 'Mission & Vision' }, location: 'header', parentId: aboutParent._id, linkType: 'custom', url: '/mission-vision', order: 2, status: 'published' },
      { label: { km: 'សារនាយកសាលា', en: "Principal's Message" }, location: 'header', parentId: aboutParent._id, linkType: 'custom', url: '/principal-message', order: 3, status: 'published' },
      { label: { km: 'គ្រូបង្រៀន និងបុគ្គលិក', en: 'Teachers & Staff' }, location: 'header', parentId: aboutParent._id, linkType: 'custom', url: '/teachers', order: 4, status: 'published' },
    ]);

    const academicsParent = await WebsiteMenu.create({
      label: { km: 'កម្មវិធីសិក្សា', en: 'Academics' },
      location: 'header',
      linkType: 'custom',
      url: '/programs',
      order: 3,
      status: 'published',
    });

    await WebsiteMenu.insertMany([
      { label: { km: 'កម្មវិធីសិក្សាទូទៅ', en: 'All Programs' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/programs', order: 1, status: 'published' },
      { label: { km: 'មត្តេយ្យសិក្សា', en: 'Kindergarten' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/programs/kindergarten', order: 2, status: 'published' },
      { label: { km: 'បឋមសិក្សា', en: 'Primary School' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/programs/primary', order: 3, status: 'published' },
      { label: { km: 'អនុវិទ្យាល័យ', en: 'Secondary School' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/programs/secondary', order: 4, status: 'published' },
      { label: { km: 'វិទ្យាល័យ', en: 'High School' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/programs/high-school', order: 5, status: 'published' },
      { label: { km: 'សម្ភារៈបរិក្ខារ', en: 'School Facilities' }, location: 'header', parentId: academicsParent._id, linkType: 'custom', url: '/facilities', order: 6, status: 'published' },
    ]);

    const admissionsParent = await WebsiteMenu.create({
      label: { km: 'ការចុះឈ្មោះ', en: 'Admissions' },
      location: 'header',
      linkType: 'custom',
      url: '/admissions',
      order: 4,
      status: 'published',
    });

    await WebsiteMenu.insertMany([
      { label: { km: 'ព័ត៌មានចុះឈ្មោះ', en: 'Admissions Guide' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/admissions', order: 1, status: 'published' },
      { label: { km: 'តម្លៃសិក្សា', en: 'Tuition & Fees' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/tuition-fees', order: 2, status: 'published' },
      { label: { km: 'សំណួរញឹកញាប់', en: 'FAQ' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/faq', order: 3, status: 'published' },
    ]);

    const communityParent = await WebsiteMenu.create({
      label: { km: 'ព័ត៌មាន និងព្រឹត្តិការណ៍', en: 'News & Media' },
      location: 'header',
      linkType: 'custom',
      url: '/news',
      order: 5,
      status: 'published',
    });

    await WebsiteMenu.insertMany([
      { label: { km: 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង', en: 'News & Announcements' }, location: 'header', parentId: communityParent._id, linkType: 'custom', url: '/news', order: 1, status: 'published' },
      { label: { km: 'ព្រឹត្តិការណ៍', en: 'Events' }, location: 'header', parentId: communityParent._id, linkType: 'custom', url: '/events', order: 2, status: 'published' },
      { label: { km: 'កម្រងរូបភាព', en: 'Photo Gallery' }, location: 'header', parentId: communityParent._id, linkType: 'custom', url: '/gallery/photos', order: 3, status: 'published' },
      { label: { km: 'កម្រងវីដេអូ', en: 'Video Gallery' }, location: 'header', parentId: communityParent._id, linkType: 'custom', url: '/gallery/videos', order: 4, status: 'published' },
      { label: { km: 'ឯកសារសាលា', en: 'School Documents' }, location: 'header', parentId: communityParent._id, linkType: 'custom', url: '/documents', order: 5, status: 'published' },
    ]);

    await WebsiteMenu.create({
      label: { km: 'ទំនាក់ទំនង', en: 'Contact' },
      location: 'header',
      linkType: 'custom',
      url: '/contact',
      order: 6,
      status: 'published',
    });

    // Footer Quick Links
    await WebsiteMenu.insertMany([
      { label: { km: 'អំពីសាលារៀន', en: 'About Us' }, location: 'footer', linkType: 'custom', url: '/about', order: 1, status: 'published' },
      { label: { km: 'ការចុះឈ្មោះចូលរៀន', en: 'Admissions' }, location: 'footer', linkType: 'custom', url: '/admissions', order: 2, status: 'published' },
      { label: { km: 'តម្លៃសិក្សា', en: 'Tuition & Fees' }, location: 'footer', linkType: 'custom', url: '/tuition-fees', order: 3, status: 'published' },
      { label: { km: 'ឯកសារសាលា', en: 'School Documents' }, location: 'footer', linkType: 'custom', url: '/documents', order: 4, status: 'published' },
      { label: { km: 'ទំនាក់ទំនង', en: 'Contact Us' }, location: 'footer', linkType: 'custom', url: '/contact', order: 5, status: 'published' },
    ]);
    void home;
  }

  // 6. Seed Homepage Builder Sections (All 12 sections)
  if ((await WebsitePageSection.countDocuments()) === 0) {
    const sections = [
      {
        sectionType: 'hero_banner',
        title: { km: 'ស្វាគមន៍មកកាន់សាលារៀនអន្តរជាតិ ព្រះនរោត្តម កម្ពុជា', en: 'Shaping Tomorrow’s Leaders in Cambodia' },
        subtitle: { km: 'ការអប់រំពីរភាសាពីថ្នាក់មត្តេយ្យដល់ថ្នាក់ទី១២', en: 'Bilingual Khmer & International K–12 Education in Phnom Penh' },
        ctaLabel: { km: 'ចុះឈ្មោះចូលរៀនឥឡូវនេះ', en: 'Apply for Admission' },
        ctaUrl: '/admissions',
        order: 1,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'welcome_message',
        title: { km: 'សារស្វាគមន៍ពីគណៈគ្រប់គ្រង', en: 'Welcome to Our Learning Community' },
        subtitle: { km: 'បរិយាកាសសិក្សាដ៏កក់ក្តៅ និងប្រកបដោយគុណភាព', en: 'Where Tradition Meets Innovation' },
        description: {
          km: 'យើងខ្ញុំប្តេជ្ញាជំរុញសក្តានុពលសិស្សានុសិស្សគ្រប់រូបតាមរយៈការបង្រៀនទំនើប និងសីលធម៌ល្អ។',
          en: 'We empower students with strong academic foundations, digital fluency, and ethical values to thrive locally and globally.',
        },
        ctaLabel: { km: 'អានសារនាយកសាលា', en: "Read Principal's Message" },
        ctaUrl: '/principal-message',
        order: 2,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'about_school',
        title: { km: 'អំពីសាលារៀនរបស់យើង', en: 'About Our School' },
        description: {
          km: 'បទពិសោធន៍អប់រំជាង ១៥ ឆ្នាំ ជាមួយគ្រូបង្រៀនជាតិ និងអន្តរជាតិមានគុណវុឌ្ឍិខ្ពស់។',
          en: 'Over 15 years of academic excellence in Phnom Penh, accredited by MoEYS with dedicated local and international educators.',
        },
        ctaLabel: { km: 'ស្វែងយល់បន្ថែម', en: 'Discover More' },
        ctaUrl: '/about',
        items: [
          { labelKm: 'សិស្សានុសិស្ស', labelEn: 'Students Enrolled', value: '1,450+' },
          { labelKm: 'គ្រូបង្រៀន', labelEn: 'Qualified Teachers', value: '95+' },
          { labelKm: 'អត្រាប្រឡងជាប់បាក់ឌុប', labelEn: 'BacII Pass Rate', value: '99.2%' },
        ],
        order: 3,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'mission_vision',
        title: { km: 'បេសកកម្ម និងចក្ខុវិស័យ', en: 'Mission & Vision' },
        items: [
          {
            titleKm: 'ចក្ខុវិស័យ',
            titleEn: 'Our Vision',
            textKm: 'ក្លាយជាគ្រឹះស្ថានអប់រំឈានមុខគេនៅកម្ពុជា។',
            textEn: 'To be Cambodia’s leading bilingual school shaping confident, compassionate global citizens.',
          },
          {
            titleKm: 'បេសកកម្ម',
            titleEn: 'Our Mission',
            textKm: 'ផ្តល់ការអប់រំប្រកបដោយគុណភាព និងសីលធម៌។',
            textEn: 'To deliver rigorous Khmer & International curricula in a safe, inspiring environment.',
          },
        ],
        order: 4,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'academic_programs',
        title: { km: 'កម្មវិធីសិក្សាតាមកម្រិត', en: 'Academic Programs' },
        subtitle: { km: 'ជ្រើសរើសកម្រិតសិក្សាដែលសមស្របសម្រាប់កូនរបស់លោកអ្នក', en: 'Tailored pathways from early years to university readiness' },
        items: [
          { titleKm: 'មត្តេយ្យសិក្សា', titleEn: 'Kindergarten', descKm: 'អាយុ ៣ - ៥ ឆ្នាំ', descEn: 'Ages 3–5 • Play-based bilingual foundation', url: '/programs/kindergarten' },
          { titleKm: 'បឋមសិក្សា', titleEn: 'Primary School', descKm: 'ថ្នាក់ទី ១ - ៦', descEn: 'Grades 1–6 • Core literacy, math & STEM', url: '/programs/primary' },
          { titleKm: 'អនុវិទ្យាល័យ', titleEn: 'Secondary School', descKm: 'ថ្នាក់ទី ៧ - ៩', descEn: 'Grades 7–9 • Inquiry, labs & national diploma', url: '/programs/secondary' },
          { titleKm: 'វិទ្យាល័យ', titleEn: 'High School', descKm: 'ថ្នាក់ទី ១០ - ១២', descEn: 'Grades 10–12 • BacII & global university prep', url: '/programs/high-school' },
        ],
        order: 5,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'school_facilities',
        title: { km: 'សម្ភារៈបរិក្ខារទំនើប', en: 'World-Class Campus Facilities' },
        items: [
          { titleKm: 'បន្ទប់ពិសោធន៍ STEM', titleEn: 'STEM & Science Labs', descKm: 'ឧបករណ៍ពិសោធន៍ទំនើប', descEn: 'Hands-on physics, chemistry, and robotics labs.' },
          { titleKm: 'បណ្ណាល័យពីរភាសា', titleEn: 'Bilingual Library', descKm: 'សៀវភៅជាង ១០,០០០ ក្បាល', descEn: '10,000+ Khmer and English books & digital resources.' },
          { titleKm: 'ទីលានកីឡា', titleEn: 'Sports Complex', descKm: 'បាល់ទាត់ បាល់បោះ និងហែលទឹក', descEn: 'Covered basketball courts and football pitch.' },
        ],
        order: 6,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'why_choose_us',
        title: { km: 'ហេតុអ្វីជ្រើសរើសសាលារៀនយើង?', en: 'Why Choose Our School?' },
        items: [
          { titleKm: 'កម្មវិធីសិក្សាពីរភាសា', titleEn: 'Dual Khmer & English Curriculum', descKm: 'ទទួលស្គាល់ដោយក្រសួងអប់រំ', descEn: 'MoEYS accredited plus international English.' },
          { titleKm: 'ថ្នាក់រៀនខ្នាតតូច', titleEn: 'Small Class Sizes', descKm: 'អតិបរមា ២៥ នាក់ក្នុងមួយថ្នាក់', descEn: 'Max 25 students for personalized attention.' },
          { titleKm: 'សុវត្ថិភាពខ្ពស់', titleEn: 'Safe & Caring Campus', descKm: 'សន្តិសុខ ២៤ ម៉ោង និងគិលានុបដ្ឋាយិកា', descEn: '24/7 campus security and full-time school nurse.' },
        ],
        order: 7,
        isVisible: true,
        status: 'published',
      },
      { sectionType: 'latest_news', title: { km: 'ព័ត៌មានថ្មីៗ', en: 'Latest News & Announcements' }, order: 8, isVisible: true, status: 'published' },
      { sectionType: 'upcoming_events', title: { km: 'ព្រឹត្តិការណ៍នាពេលខាងមុខ', en: 'Upcoming School Events' }, order: 9, isVisible: true, status: 'published' },
      { sectionType: 'gallery', title: { km: 'កម្រងរូបភាពសកម្មភាពសិស្ស', en: 'Campus Life Gallery' }, order: 10, isVisible: true, status: 'published' },
      {
        sectionType: 'testimonials',
        title: { km: 'មតិរបស់មាតាបិតា', en: 'What Parents Say' },
        items: [
          { name: 'Channary Meas', roleKm: 'មាតាបិតាសិស្សថ្នាក់ទី ៥', roleEn: 'Parent of Grade 5 Student', quoteKm: 'កូនខ្ញុំមានទំនុកចិត្ត និងចូលចិត្តទៅសាលារៀនជារៀងរាល់ថ្ងៃ។', quoteEn: 'My daughter’s confidence in both Khmer and English has grown tremendously.' },
          { name: 'Rithy Seng', roleKm: 'មាតាបិតាសិស្សថ្នាក់ទី ១១', roleEn: 'Parent of Grade 11 Student', quoteKm: 'គ្រូបង្រៀនយកចិត្តទុកដាក់ខ្ពស់ និងតាមដានការសិក្សាជានិច្ច។', quoteEn: 'The teachers are attentive and keep parents updated every semester.' },
        ],
        order: 11,
        isVisible: true,
        status: 'published',
      },
      {
        sectionType: 'contact_info',
        subtitle: { km: 'ទំនាក់ទំនង និងទស្សនកិច្ចសាលា', en: 'Admissions & Campus Visits' },
        title: { km: 'ទំនាក់ទំនង និងទីតាំងសាលា', en: 'Visit & Contact Our Campus' },
        description: {
          km: 'សូមអញ្ជើញមកទស្សនកិច្ចសាលារៀនរបស់យើងខ្ញុំ ឬទាក់ទងមកកាន់ក្រុមការងារចុះឈ្មោះសម្រាប់ព័ត៌មានបន្ថែម។',
          en: 'Schedule a campus tour or reach out to our admissions team for enrollment details and program guidance.',
        },
        ctaLabel: { km: 'ទំនាក់ទំនងមកយើងខ្ញុំ', en: 'Apply Now' },
        ctaUrl: '/contact',
        order: 12,
        isVisible: true,
        status: 'published',
      },
    ];
    await WebsitePageSection.insertMany(sections);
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
