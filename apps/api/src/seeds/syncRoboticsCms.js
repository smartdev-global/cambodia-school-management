import mongoose from 'mongoose';
import { connectDB } from '../config/db.js';
import { env } from '../config/env.js';
import {
  User,
  WebsitePage,
  WebsiteMenu,
  WebsitePageSection,
  WebsiteBanner,
  WebsiteCategory,
  WebsiteContent,
  WebsiteEvent,
  WebsiteSeo,
} from '../models/index.js';
import { clearAllCache } from '../config/cache.js';
import {
  buildRoboticsPages,
  buildRoboticsSections,
  buildRoboticsSeo,
  seedMenusForRobotics,
} from './roboticsCmsData.js';

async function sync() {
  await connectDB(env.mongodbUri);

  const adminUser = await User.findOne({ deletedAt: null }).sort({ createdAt: 1 }).lean();
  const authorId = adminUser?._id || null;
  const now = new Date();

  // 1. Upsert Pages (keep any extra custom pages, update/add core Robotics & CIA-style pages)
  const pages = buildRoboticsPages(now);
  for (const p of pages) {
    await WebsitePage.findOneAndUpdate(
      { slug: p.slug },
      { $set: { ...p, updatedBy: authorId }, $setOnInsert: { createdBy: authorId } },
      { upsert: true, new: true }
    );
  }

  // 2. Replace Header & Footer Menus with CIA-style Siem Reap Robotics Navigation
  await WebsiteMenu.deleteMany({});
  await seedMenusForRobotics(WebsiteMenu);

  // 3. Replace Homepage Sections with 12 Siem Reap Robotics Sections
  await WebsitePageSection.deleteMany({});
  await WebsitePageSection.insertMany(buildRoboticsSections());

  // 4. Update Hero Banner if default or empty
  const existingHero = await WebsiteBanner.findOne({ placement: 'hero' });
  const bannerPayload = {
    title: {
      km: 'បើកទទួលចុះឈ្មោះសិស្សអាយុ ៦–១៨ ឆ្នាំ • STEM, រ៉ូបូត និង AI',
      en: '2026–2027 STEM, Robotics & AI Admissions Open (Ages 6–18)',
    },
    subtitle: {
      km: 'Creative Coding • Robotics & Automation • Smart Devices & IoT • AI & Future Technologies',
      en: 'Master Creative Coding, Robotics, Smart Devices (IoT), and Artificial Intelligence through hands-on labs in Siem Reap.',
    },
    ctaLabel: { km: 'ដាក់ពាក្យ និងកក់ទស្សនកិច្ច', en: 'Apply & Book Tour' },
    ctaUrl: '/admissions',
    placement: 'hero',
    order: 1,
    status: 'published',
  };
  if (existingHero) {
    Object.assign(existingHero, bannerPayload);
    await existingHero.save();
  } else {
    await WebsiteBanner.create({ ...bannerPayload, imageUrl: '/images/banner-campus.svg' });
  }

  // 5. Upsert STEM News & Events
  let newsCat = await WebsiteCategory.findOne({ slug: 'stem-ai-news' });
  if (!newsCat) {
    newsCat = await WebsiteCategory.create({
      name: { km: 'ព័ត៌មាន STEM និង AI', en: 'STEM & AI News' },
      slug: 'stem-ai-news',
      description: { km: 'ព័ត៌មាន និងសមិទ្ធផលសិស្ស', en: 'Robotics, Coding, IoT & AI campus highlights' },
      order: 1,
      isActive: true,
    });
  }

  const roboticsArticles = [
    {
      slug: 'siem-reap-robotics-students-ai-showcase-2026',
      title: {
        km: 'សិស្សានុសិស្សបង្ហាញស្នាដៃ AI និង IoT ក្នុងកម្មវិធី STEM Showcase 2026',
        en: 'Students Present Smart IoT & AI Prototypes at Siem Reap STEM Showcase 2026',
      },
      excerpt: {
        km: 'គម្រោងកសិកម្មឆ្លាតវៃ និងរ៉ូបូតស្វ័យប្រវត្តិរបស់សិស្សអាយុ ៦–១៨ ឆ្នាំ។',
        en: 'Young innovators aged 6–18 demonstrated autonomous robots, smart-farm IoT sensors, and Python AI apps.',
      },
      body: {
        km: '<p>សិស្សានុសិស្សពីកម្មវិធីសិក្សាទាំង ៤ របស់សាលារៀនរ៉ូបូតសៀមរាប បានបង្ហាញស្នាដៃបច្ចេកវិទ្យាដ៏គួរឱ្យចាប់អារម្មណ៍ជូនមាតាបិតា និងភ្ញៀវកិត្តិយស។</p>',
        en: '<p>Students across all four tracks—Creative Coding, Robotics &amp; Automation, Smart Devices &amp; IoT, and AI &amp; Future Technologies—showcased working prototypes built in our Siem Reap STEM labs.</p>',
      },
      type: 'news',
      categoryId: newsCat._id,
      authorId,
      featuredImage: '/images/news-olympiad.svg',
      approvalStatus: 'approved',
      status: 'published',
      publishedAt: now,
      isFeatured: true,
    },
    {
      slug: 'free-weekend-robotics-ai-trial-sessions',
      title: {
        km: 'ការបើកថ្នាក់សាកល្បងរ៉ូបូត និង AI ដោយឥតគិតថ្លៃរៀងរាល់ចុងសប្តាហ៍',
        en: 'Free Weekend Robotics, Coding & AI Trial Sessions for Ages 6–18',
      },
      excerpt: {
        km: 'អញ្ជើញមាតាបិតានាំកូនៗមកសាកល្បងរៀនរ៉ូបូត និងសរសេរកូដនៅសៀមរាប។',
        en: 'Book a complimentary hands-on STEM lab trial session and meet our Siem Reap instructors.',
      },
      body: {
        km: '<p>សូមចុះឈ្មោះសម្រាប់វគ្គសាកល្បងដោយឥតគិតថ្លៃរៀងរាល់ថ្ងៃសៅរ៍ និងថ្ងៃអាទិត្យ។</p>',
        en: '<p>Parents in Siem Reap can register their children (ages 6–18) for a free weekend trial session in Creative Coding or Robotics &amp; Automation.</p>',
      },
      type: 'announcement',
      categoryId: newsCat._id,
      authorId,
      featuredImage: '/images/news-orientation.svg',
      approvalStatus: 'approved',
      status: 'published',
      publishedAt: now,
    },
  ];

  for (const art of roboticsArticles) {
    await WebsiteContent.findOneAndUpdate(
      { slug: art.slug },
      { $set: art },
      { upsert: true, new: true }
    );
  }

  const nextMonth = new Date(Date.now() + 1000 * 60 * 60 * 24 * 20);
  await WebsiteEvent.findOneAndUpdate(
    { slug: 'siem-reap-youth-robotics-ai-hackathon-2026' },
    {
      $set: {
        title: {
          km: 'ការប្រកួតរ៉ូបូត និង AI យុវជនសៀមរាប ២០២៦',
          en: 'Siem Reap Youth Robotics & AI Hackathon 2026',
        },
        description: {
          km: 'ការប្រកួតប្រជែងសរសេរកូដ រ៉ូបូតស្វ័យប្រវត្តិ និងគម្រោង IoT សម្រាប់សិស្សអាយុ ៦–១៨ ឆ្នាំ។',
          en: 'Hands-on coding, autonomous robotics, and IoT innovation challenge for young creators aged 6 to 18.',
        },
        startDate: nextMonth,
        location: {
          km: 'សាលារៀនរ៉ូបូតសៀមរាប (Siem Reap Campus)',
          en: 'Siem Reap Robotics School Main Lab',
        },
        coverImage: '/images/event-stem.svg',
        status: 'published',
        publishedAt: now,
      },
    },
    { upsert: true, new: true }
  );

  for (const seoItem of buildRoboticsSeo()) {
    await WebsiteSeo.findOneAndUpdate(
      { routeKey: seoItem.routeKey },
      { $set: seoItem },
      { upsert: true, new: true }
    );
  }

  clearAllCache();
  console.log('Synced Siem Reap Robotics School CMS content (preserved settings, users, roles, students & teachers).');
  await mongoose.disconnect();
  process.exit(0);
}

sync().catch((err) => {
  console.error('Sync failed:', err);
  process.exit(1);
});
