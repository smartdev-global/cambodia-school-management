export function buildRoboticsPages(now = new Date()) {
  return [
    {
      slug: 'about',
      template: 'about',
      title: { km: 'អំពីសាលារៀនរ៉ូបូតសៀមរាប', en: 'About Siem Reap Robotics School' },
      excerpt: {
        km: 'ស្វែងយល់ពីការអប់រំ STEM និង AI ឈានមុខគេសម្រាប់កុមារ និងយុវជនអាយុ ៦ ដល់ ១៨ ឆ្នាំនៅខេត្តសៀមរាប។',
        en: 'Discover Siem Reap’s premier STEM, Robotics, and AI learning academy empowering students aged 6 to 18.',
      },
      content: {
        km: '<p>សាលារៀនរ៉ូបូតសៀមរាប (Siem Reap Robotics School) ផ្តល់ជូននូវការអប់រំផ្នែកវិទ្យាសាស្ត្រ បច្ចេកវិទ្យា វិស្វកម្ម គណិតវិទ្យា (STEM) និងបញ្ញាសិប្បនិម្មិត (AI) សម្រាប់កុមារ និងយុវជនអាយុពី ៦ ដល់ ១៨ ឆ្នាំ។</p><p>កម្មវិធីសិក្សារបស់យើងផ្តោតលើការអនុវត្តផ្ទាល់ ការគិតបែបវិភាគ ការការពារសុវត្ថិភាពកុមារ និងការត្រៀមខ្លួនសម្រាប់ការប្រកួតប្រជែងថ្នាក់ជាតិ និងអន្តរជាតិ។</p>',
        en: '<p><strong>Siem Reap Robotics School</strong> provides world-class STEM and Artificial Intelligence (AI) education for children and youth aged <strong>6 to 18 years</strong> through four structured, hands-on learning programs: <em>Creative Coding</em>, <em>Robotics and Automation</em>, <em>Smart Devices and the Internet of Things (IoT)</em>, and <em>Artificial Intelligence (AI) and Future Technologies</em>.</p><p>Inspired by leading international school standards, our campus combines project-based inquiry, strict child-protection and safety standards, small mentorship groups, and modern engineering laboratories so every student builds real-world confidence and digital fluency.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'mission-vision',
      template: 'mission_vision',
      title: { km: 'បេសកកម្ម និងចក្ខុវិស័យ', en: 'Mission & Vision' },
      excerpt: {
        km: 'គោលដៅ និងតម្លៃស្នូលក្នុងការបណ្តុះអ្នកច្នៃប្រឌិតវ័យក្មេងកម្ពុជា។',
        en: 'Our guiding purpose, core STEM values, and vision for Cambodia’s next generation of innovators.',
      },
      content: {
        km: '<h3>ចក្ខុវិស័យ</h3><p>ក្លាយជាមជ្ឈមណ្ឌលអប់រំ STEM រ៉ូបូត និង AI ឈានមុខគេនៅកម្ពុជា ដែលបណ្តុះបណ្តាលសិស្សអាយុ ៦–១៨ ឆ្នាំឱ្យក្លាយជាអ្នកបង្កើតបច្ចេកវិទ្យាប្រកបដោយក្រមសីលធម៌។</p><h3>បេសកកម្ម</h3><p>ផ្តល់បរិយាកាសសិក្សាដែលមានសុវត្ថិភាព ការអនុវត្តផ្ទាល់ ១០០% និងការណែនាំពីគ្រូជំនាញ ដើម្បីអភិវឌ្ឍជំនាញសរសេរកូដ រ៉ូបូត IoT និង AI។</p>',
        en: '<h3>Our Vision</h3><p>To be Cambodia’s leading STEM, Robotics, and AI academy inspiring young learners aged 6–18 to become ethical, confident creators of future technology.</p><h3>Our Mission</h3><p>To deliver hands-on, project-based learning in Creative Coding, Robotics, IoT, and AI within a safe, supportive campus aligned with international educational excellence.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'principal-message',
      template: 'principal_message',
      title: { km: 'សារស្វាគមន៍របស់នាយកសាលា', en: "Principal's Message" },
      excerpt: {
        km: 'សារស្វាគមន៍ពីគណៈគ្រប់គ្រងសាលារៀនរ៉ូបូតសៀមរាបដល់មាតាបិតា និងសិស្សានុសិស្ស។',
        en: 'A welcome message from our School Leadership on preparing young innovators for an AI-driven future.',
      },
      content: {
        km: '<p>សួស្តីមាតាបិតា អាណាព្យាបាល និងសិស្សានុសិស្សជាទីស្រឡាញ់! នៅសាលារៀនរ៉ូបូតសៀមរាប យើងជឿជាក់ថាកុមារគ្រប់រូបមិនត្រឹមតែជាអ្នកប្រើប្រាស់បច្ចេកវិទ្យាប៉ុណ្ណោះទេ ប៉ុន្តែជាអ្នកបង្កើតដំណោះស្រាយសម្រាប់អនាគត។</p>',
        en: '<p>Dear Parents, Guardians, and Future Innovators, welcome to Siem Reap Robotics School. Our commitment is to nurture curiosity, teamwork, and real engineering capability in every student from age 6 to 18—turning screen time into creative problem-solving, robotics engineering, and responsible AI mastery.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'programs',
      template: 'program',
      title: { km: 'កម្មវិធីសិក្សា STEM និង AI (អាយុ ៦–១៨ ឆ្នាំ)', en: 'STEM & AI Learning Programs (Ages 6–18)' },
      excerpt: {
        km: 'កម្មវិធីសិក្សាជំនាញចំនួន ៤៖ Creative Coding, Robotics, IoT និង AI។',
        en: 'Four progressive learning pathways for children aged 6 to 18 years.',
      },
      content: {
        km: '<p>សាលារៀនរ៉ូបូតសៀមរាប ផ្តល់ការអប់រំ STEM និង AI សម្រាប់កុមារអាយុ ៦ ដល់ ១៨ ឆ្នាំ តាមរយៈកម្មវិធីសិក្សាចំនួន ៤៖</p><ul><li><strong>Creative Coding</strong> — ការសរសេរកូដច្នៃប្រឌិត</li><li><strong>Robotics and Automation</strong> — រ៉ូបូត និងស្វ័យប្រវត្តិកម្ម</li><li><strong>Smart Devices and the Internet of Things (IoT)</strong> — ឧបករណ៍ឆ្លាតវៃ និង IoT</li><li><strong>Artificial Intelligence (AI) and Future Technologies</strong> — បញ្ញាសិប្បនិម្មិត និងបច្ចេកវិទ្យាអនាគត</li></ul>',
        en: '<p>Siem Reap Robotics School provides comprehensive STEM and AI education for children aged <strong>6 to 18 years</strong> through four structured, hands-on learning programs:</p><ul><li><strong>1. Creative Coding</strong> — Block programming, interactive storytelling, Python, web apps, and game development.</li><li><strong>2. Robotics and Automation</strong> — Mechanical design, sensors, actuators, autonomous navigation, and robotics competitions.</li><li><strong>3. Smart Devices and the Internet of Things (IoT)</strong> — Microcontrollers (Arduino &amp; ESP32), circuit design, and connected smart-home/agri-tech systems.</li><li><strong>4. Artificial Intelligence (AI) and Future Technologies</strong> — Machine learning foundations, computer vision, generative AI workflows, and responsible AI ethics.</li></ul>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'programs-creative-coding',
      template: 'program',
      title: { km: 'ការសរសេរកូដច្នៃប្រឌិត (Creative Coding)', en: 'Creative Coding' },
      excerpt: {
        km: 'អាយុ ៦–១៨ ឆ្នាំ • Scratch, Python, ការបង្កើតហ្គេម និងគេហទំព័រ។',
        en: 'Ages 6–18 • Computational thinking, Scratch, Python, interactive web & game design.',
      },
      content: {
        km: '<p>កម្មវិធី Creative Coding ជួយសិស្សអភិវឌ្ឍការគិតបែបឡូជីខល និងភាពច្នៃប្រឌិតតាមរយៈការបង្កើតហ្គេម គំនូរជីវចល Python និងកម្មវិធីគេហទំព័រ។</p>',
        en: '<h3>Program Overview (Ages 6–18)</h3><p>Students start with visual block coding (Scratch) to master loops, conditionals, and storytelling, then progress to Python, JavaScript, interactive web applications, and 2D/3D game engineering.</p><ul><li><strong>Junior Track (Ages 6–9):</strong> Scratch, logic puzzles, interactive stories</li><li><strong>Intermediate Track (Ages 10–13):</strong> Python fundamentals, arcade games, HTML/CSS</li><li><strong>Senior Track (Ages 14–18):</strong> Full-stack web apps, algorithms, software design</li></ul>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'programs-robotics-automation',
      template: 'program',
      title: { km: 'រ៉ូបូត និងស្វ័យប្រវត្តិកម្ម (Robotics & Automation)', en: 'Robotics and Automation' },
      excerpt: {
        km: 'អាយុ ៦–១៨ ឆ្នាំ • ការរចនាមេកានិច សេនស័រ និងប្រព័ន្ធស្វ័យប្រវត្តិ។',
        en: 'Ages 6–18 • Mechanical engineering, sensors, actuators, and autonomous robotics.',
      },
      content: {
        km: '<p>សិស្សានុសិស្សរៀនផ្គុំ និងសរសេរកម្មវិធីបញ្ជារ៉ូបូតដោយប្រើសេនស័រ ម៉ូទ័រ និងការត្រៀមខ្លួនសម្រាប់ការប្រកួតរ៉ូបូតថ្នាក់ជាតិ និងអន្តរជាតិ។</p>',
        en: '<h3>Program Overview (Ages 6–18)</h3><p>Learners design, wire, and program real robots using LEGO Education, VEX, and custom mechatronic kits. Students master gear ratios, ultrasonic/color sensors, PID control, and autonomous navigation.</p><ul><li><strong>Hands-On Engineering:</strong> Build line-following, obstacle-avoiding, and robotic-arm systems</li><li><strong>Competition Readiness:</strong> Prepare for National &amp; World Robot Olympiad (WRO) challenges</li></ul>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'programs-smart-devices-iot',
      template: 'program',
      title: { km: 'ឧបករណ៍ឆ្លាតវៃ និង IoT (Smart Devices & IoT)', en: 'Smart Devices and the Internet of Things (IoT)' },
      excerpt: {
        km: 'អាយុ ៩–១៨ ឆ្នាំ • Arduino, ESP32, សៀគ្វីអេឡិចត្រូនិច និងប្រព័ន្ធឆ្លាតវៃ។',
        en: 'Ages 9–18 • Microcontrollers (Arduino/ESP32), electronics, cloud telemetry & smart automation.',
      },
      content: {
        km: '<p>សិស្សរៀនបង្កើតឧបករណ៍ឆ្លាតវៃដូចជា ប្រព័ន្ធស្រោចទឹកស្វ័យប្រវត្តិ ផ្ទះឆ្លាតវៃ និងសេនស័រតាមដានបរិស្ថានដោយប្រើ Arduino និង ESP32។</p>',
        en: '<h3>Program Overview (Ages 9–18)</h3><p>Students bridge software and hardware by building connected devices with Arduino, ESP32, Wi-Fi/Bluetooth modules, and environmental sensors.</p><ul><li><strong>Core Skills:</strong> Breadboarding, C/C++ embedded programming, MQTT/cloud dashboards</li><li><strong>Real-World Projects:</strong> Smart irrigation for Cambodia agriculture, automated home lighting, and weather stations</li></ul>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'programs-ai-future-tech',
      template: 'program',
      title: { km: 'បញ្ញាសិប្បនិម្មិត និងបច្ចេកវិទ្យាអនាគត (AI & Future Tech)', en: 'Artificial Intelligence (AI) and Future Technologies' },
      excerpt: {
        km: 'អាយុ ១២–១៨ ឆ្នាំ • Machine Learning, Computer Vision និងក្រមសីលធម៌ AI។',
        en: 'Ages 12–18 • Machine learning, computer vision, generative AI, and responsible AI ethics.',
      },
      content: {
        km: '<p>សិស្សស្វែងយល់ពីរបៀបបណ្តុះបណ្តាលម៉ូដែល Machine Learning ការវិភាគរូបភាព (Computer Vision) និងការប្រើប្រាស់ AI ប្រកបដោយទំនួលខុសត្រូវ។</p>',
        en: '<h3>Program Overview (Ages 12–18)</h3><p>Designed for teen innovators ready to understand how modern AI works under the hood—training classification models, building computer-vision robotics, and designing practical AI assistants.</p><ul><li><strong>Core Modules:</strong> Python data literacy, neural network concepts, OpenCV vision, prompt engineering &amp; AI safety</li><li><strong>Capstone Project:</strong> Students present an original AI-powered prototype at our annual Demo Day</li></ul>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'admissions',
      template: 'admissions',
      title: { km: 'ការចុះឈ្មោះចូលរៀន និងទស្សនកិច្ចសាលា', en: 'Admissions & Campus Tours' },
      excerpt: {
        km: 'បើកទទួលចុះឈ្មោះពេញមួយឆ្នាំសម្រាប់សិស្សអាយុ ៦–១៨ ឆ្នាំ។ កក់ដំណើរទស្សនកិច្ចបន្ទប់ពិសោធន៍ថ្ងៃនេះ!',
        en: 'Year-round enrollment for ages 6–18. Book a personalized campus & STEM lab tour today.',
      },
      content: {
        km: '<p>ការចុះឈ្មោះចូលរៀនបើកជារៀងរាល់ថ្ងៃតាមកម្រិតអាយុ (៦–១៨ ឆ្នាំ)។ គ្រួសារអាចកក់ដំណើរទស្សនកិច្ចសាលា និងវាយតម្លៃកម្រិតសិក្សាដោយឥតគិតថ្លៃ។</p>',
        en: '<h3>Simple 4-Step Enrollment Process</h3><ol><li><strong>Book a Campus Tour:</strong> Visit our Siem Reap STEM &amp; AI labs and meet our instructors.</li><li><strong>Free Trial &amp; Placement:</strong> Your child tries a guided coding/robotics activity so we recommend the right level.</li><li><strong>Submit Application:</strong> Complete the online admission form below with student &amp; guardian details.</li><li><strong>Welcome to Class:</strong> Receive your lab kit, class schedule, and parent portal access.</li></ol>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'tuition-fees',
      template: 'tuition_fees',
      title: { km: 'តម្លៃសិក្សា និងអាហារូបករណ៍', en: 'Tuition, Fees & Scholarships' },
      excerpt: {
        km: 'តម្លៃសិក្សាតម្លាភាព និងការបញ្ចុះតម្លៃសម្រាប់បងប្អូនបង្កើត និងសិស្សពូកែ។',
        en: 'Flexible term & annual STEM tuition plans with sibling discounts and merit scholarships.',
      },
      content: {
        km: '<ul><li>Creative Coding (អាយុ ៦–១៨)៖ ចាប់ពី $120 / វគ្គ</li><li>Robotics & Automation៖ ចាប់ពី $150 / វគ្គ</li><li>Smart Devices & IoT៖ ចាប់ពី $160 / វគ្គ</li><li>AI & Future Technologies៖ ចាប់ពី $180 / វគ្គ</li></ul>',
        en: '<ul><li><strong>Creative Coding (Ages 6–18):</strong> From $120 / term (materials included)</li><li><strong>Robotics &amp; Automation (Ages 6–18):</strong> From $150 / term (robotics kits provided in-lab)</li><li><strong>Smart Devices &amp; IoT (Ages 9–18):</strong> From $160 / term (Arduino/ESP32 lab kits)</li><li><strong>AI &amp; Future Technologies (Ages 12–18):</strong> From $180 / term (GPU workstation &amp; project mentoring)</li></ul><p>10% sibling discount and merit STEM scholarships available for qualifying students.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'facilities',
      template: 'facilities',
      title: { km: 'សម្ភារៈបរិក្ខារ និងបន្ទប់ពិសោធន៍ STEM', en: 'STEM Labs & Campus Facilities' },
      excerpt: {
        km: 'បន្ទប់ពិសោធន៍រ៉ូបូត បន្ទប់ AI & Coding និងទីធ្លាប្រកួតប្រជែងស្តង់ដារអន្តរជាតិ។',
        en: 'Modern Robotics Lab, AI & Coding Studio, IoT Makerspace, and safe child-friendly campus.',
      },
      content: {
        km: '<p>សាលារៀនមានបំពាក់បន្ទប់ពិសោធន៍រ៉ូបូត បន្ទប់កុំព្យូទ័រ AI ឧបករណ៍ IoT ទីធ្លាសាកល្បងរ៉ូបូត និងប្រព័ន្ធសុវត្ថិភាពសិស្សពេញលេញ។</p>',
        en: '<p>Our Siem Reap campus is purpose-built for hands-on innovation: dedicated Robotics &amp; Mechatronics Labs, AI Workstations, an IoT Electronics Makerspace, an official Competition Arena, and 24/7 child-safe campus security.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'faq',
      template: 'faq',
      title: { km: 'សំណួរដែលសួរញឹកញាប់', en: 'Frequently Asked Questions' },
      excerpt: {
        km: 'ចម្លើយចំពោះសំណួរទូទៅអំពីការចុះឈ្មោះ ឧបករណ៍សិក្សា និងកម្រិតអាយុ។',
        en: 'Answers for parents on age groups, equipment, class schedules, and bilingual instruction.',
      },
      content: {
        km: '<h4>តើសិស្សត្រូវមានកុំព្យូទ័រផ្ទាល់ខ្លួនទេ?</h4><p>មិនចាំបាច់ទេ សាលាផ្តល់ជូនកុំព្យូទ័រ និងឧបករណ៍រ៉ូបូតគ្រប់គ្រាន់ក្នុងបន្ទប់ពិសោធន៍។</p>',
        en: '<h4>Does my child need prior coding or robotics experience?</h4><p>No prior experience is required. Students begin with a free placement session and join an age-appropriate cohort.</p><h4>Are laptops and robotics kits provided?</h4><p>Yes! All workstations, LEGO/VEX robotics kits, and Arduino/ESP32 hardware are provided in our labs.</p><h4>What languages are used in class?</h4><p>Instruction is delivered in supportive bilingual English &amp; Khmer so students build both technical vocabulary and global readiness.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
    {
      slug: 'contact',
      template: 'contact',
      title: { km: 'ទំនាក់ទំនងមកយើងខ្ញុំ', en: 'Contact Us' },
      excerpt: {
        km: 'ទាក់ទងក្រុមការងារចុះឈ្មោះ ឬកក់ដំណើរទស្សនកិច្ចសាលារៀនរ៉ូបូតសៀមរាប។',
        en: 'Reach our Siem Reap admissions team or book a campus tour.',
      },
      content: {
        km: '<p>សូមទាក់ទងមកយើងខ្ញុំតាមរយៈទូរស័ព្ទ Telegram ឬផ្ញើសារតាមទម្រង់ខាងក្រោម។</p>',
        en: '<p>Have questions about our Creative Coding, Robotics, IoT, or AI programs? Send us a message or schedule a campus tour below.</p>',
      },
      status: 'published',
      publishedAt: now,
    },
  ];
}

export function buildRoboticsSections() {
  return [
    {
      sectionType: 'hero_banner',
      title: {
        km: 'អប់រំ STEM រ៉ូបូត និង AI សម្រាប់អ្នកច្នៃប្រឌិតវ័យក្មេង',
        en: 'STEM, Robotics & AI Education for Ages 6–18',
      },
      subtitle: {
        km: 'Creative Coding • Robotics & Automation • Smart Devices & IoT • AI & Future Tech',
        en: 'Creative Coding • Robotics & Automation • Smart Devices & IoT • AI & Future Technologies',
      },
      ctaLabel: { km: 'ដាក់ពាក្យ និងកក់ទស្សនកិច្ចសាលា', en: 'Apply & Book Campus Tour' },
      ctaUrl: '/admissions',
      order: 1,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'welcome_message',
      title: {
        km: 'ស្វាគមន៍មកកាន់សាលារៀនរ៉ូបូតសៀមរាប',
        en: 'Welcome to Siem Reap Robotics School',
      },
      subtitle: {
        km: 'អាយុ ៦ ដល់ ១៨ ឆ្នាំ • រៀនតាមរយៈការអនុវត្តផ្ទាល់',
        en: 'Future-Ready STEM & AI Academy • Ages 6 to 18',
      },
      description: {
        km: 'យើងខ្ញុំផ្តល់ការអប់រំ STEM និង AI ដែលមានគុណភាពខ្ពស់ តាមរយៈកម្មវិធីសិក្សា ៤ ជំនាញ ដើម្បីកសាងអ្នកបង្កើតបច្ចេកវិទ្យាជំនាន់ថ្មីនៅខេត្តសៀមរាប។',
        en: 'Providing hands-on STEM and AI education for children aged 6 to 18 in Siem Reap—transforming curiosity into real coding, robotics, IoT, and AI engineering skills.',
      },
      ctaLabel: { km: 'អានសារនាយកសាលា', en: "Read Principal's Message" },
      ctaUrl: '/principal-message',
      order: 2,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'about_school',
      title: { km: 'អំពីសាលារៀនរ៉ូបូតសៀមរាប', en: 'About Siem Reap Robotics School' },
      description: {
        km: 'សាលារៀនរ៉ូបូតសៀមរាប បណ្តុះបណ្តាលសិស្សានុសិស្សអាយុ ៦ ដល់ ១៨ ឆ្នាំ លើជំនាញ Creative Coding, Robotics, IoT និង AI ជាមួយគ្រូជំនាញ និងបរិយាកាសសុវត្ថិភាព។',
        en: 'Modeled on international STEM excellence, Siem Reap Robotics School equips youth aged 6 to 18 with computational thinking, mechatronics, connected IoT engineering, and ethical AI literacy.',
      },
      ctaLabel: { km: 'ស្វែងយល់បន្ថែម', en: 'Discover Our School' },
      ctaUrl: '/about',
      items: [
        { labelKm: 'កម្រិតអាយុសិស្ស', labelEn: 'Student Age Range', value: '6–18 Yrs' },
        { labelKm: 'កម្មវិធីសិក្សាស្នូល', labelEn: 'Core STEM & AI Tracks', value: '4 Tracks' },
        { labelKm: 'ការអនុវត្តផ្ទាល់ក្នុងបន្ទប់ Lab', labelEn: 'Hands-On Lab Learning', value: '100%' },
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
          textKm: 'ក្លាយជាគ្រឹះស្ថានអប់រំ STEM រ៉ូបូត និង AI ឈានមុខគេនៅកម្ពុជា សម្រាប់អ្នកច្នៃប្រឌិតវ័យក្មេង។',
          textEn: 'To be Cambodia’s premier STEM & AI academy shaping confident, ethical young technology creators.',
        },
        {
          titleKm: 'បេសកកម្ម',
          titleEn: 'Our Mission',
          textKm: 'ផ្តល់ការអប់រំ STEM & AI ប្រកបដោយសុវត្ថិភាព និងការអនុវត្តផ្ទាល់តាមស្តង់ដារអន្តរជាតិ។',
          textEn: 'To deliver project-based Creative Coding, Robotics, IoT, and AI education in a safe, inspiring environment.',
        },
      ],
      order: 4,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'academic_programs',
      title: { km: 'កម្មវិធីសិក្សាទាំង ៤ (អាយុ ៦–១៨ ឆ្នាំ)', en: 'Four Core Learning Programs (Ages 6–18)' },
      subtitle: {
        km: 'ផ្លូវសិក្សា STEM និង AI ដែលរចនាឡើងសម្រាប់កុមារ និងយុវជនគ្រប់កម្រិត',
        en: 'Structured hands-on STEM & AI pathways from beginner creators to advanced innovators',
      },
      items: [
        {
          titleKm: 'Creative Coding',
          titleEn: 'Creative Coding',
          descKm: 'អាយុ ៦–១៨ ឆ្នាំ • Scratch, Python, ការបង្កើតហ្គេម និងកម្មវិធីគេហទំព័រ',
          descEn: 'Ages 6–18 • Computational thinking, Scratch, Python, interactive web & game design.',
          url: '/programs/creative-coding',
        },
        {
          titleKm: 'Robotics and Automation',
          titleEn: 'Robotics and Automation',
          descKm: 'អាយុ ៦–១៨ ឆ្នាំ • រចនាមេកានិច សេនស័រ ម៉ូទ័រ និងរ៉ូបូតស្វ័យប្រវត្តិ',
          descEn: 'Ages 6–18 • Mechanical engineering, sensors, actuators & autonomous competition robots.',
          url: '/programs/robotics-automation',
        },
        {
          titleKm: 'Smart Devices & IoT',
          titleEn: 'Smart Devices and the Internet of Things (IoT)',
          descKm: 'អាយុ ៩–១៨ ឆ្នាំ • Arduino, ESP32, សៀគ្វីអេឡិចត្រូនិច និងប្រព័ន្ធឆ្លាតវៃ',
          descEn: 'Ages 9–18 • Microcontrollers, electronics, sensors & cloud-connected smart systems.',
          url: '/programs/smart-devices-iot',
        },
        {
          titleKm: 'AI & Future Technologies',
          titleEn: 'Artificial Intelligence (AI) and Future Technologies',
          descKm: 'អាយុ ១២–១៨ ឆ្នាំ • Machine Learning, Computer Vision និងក្រមសីលធម៌ AI',
          descEn: 'Ages 12–18 • Machine learning, computer vision, generative AI & responsible AI ethics.',
          url: '/programs/ai-future-tech',
        },
      ],
      order: 5,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'school_facilities',
      title: { km: 'បន្ទប់ពិសោធន៍ និងបរិក្ខារទំនើប', en: 'STEM Labs & Campus Facilities' },
      items: [
        {
          titleKm: 'បន្ទប់ពិសោធន៍រ៉ូបូត និងស្វ័យប្រវត្តិកម្ម',
          titleEn: 'Robotics & Mechatronics Lab',
          descKm: 'បំពាក់ឧបករណ៍ LEGO, VEX និងទីលានប្រកួតរ៉ូបូតស្តង់ដារ',
          descEn: 'Equipped with LEGO, VEX, and custom autonomous robot testing arenas.',
        },
        {
          titleKm: 'បន្ទប់ AI & Creative Coding',
          titleEn: 'AI & Coding Studio',
          descKm: 'កុំព្យូទ័រទំនើបសម្រាប់ការសរសេរកូដ Python, Game Dev និង AI',
          descEn: 'Dedicated workstations for Python, web engineering, and AI model training.',
        },
        {
          titleKm: 'មជ្ឈមណ្ឌល IoT Makerspace',
          titleEn: 'IoT & Electronics Makerspace',
          descKm: 'ឧបករណ៍ Arduino, ESP32 សេនស័រ និងម៉ាស៊ីនព្រីន 3D',
          descEn: 'Arduino/ESP32 kits, soldering stations, smart sensors, and 3D prototyping.',
        },
      ],
      order: 6,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'why_choose_us',
      title: { km: 'ហេតុអ្វីជ្រើសរើសសាលារៀនរ៉ូបូតសៀមរាប?', en: 'Why Choose Siem Reap Robotics School?' },
      items: [
        {
          titleKm: 'រៀនតាមរយៈគម្រោងជាក់ស្តែង',
          titleEn: '100% Project-Based STEM',
          descKm: 'សិស្សបង្កើតផលិតផលពិតនៅរាល់វគ្គសិក្សា',
          descEn: 'Every student builds, tests, and presents working coding, robot, or AI projects.',
        },
        {
          titleKm: 'ថ្នាក់រៀនខ្នាតតូច និងគ្រូជំនាញ',
          titleEn: 'Small Mentorship Cohorts',
          descKm: 'ការយកចិត្តទុកដាក់ខ្ពស់លើសិស្សម្នាក់ៗ (១៥:១)',
          descEn: 'Low student-to-instructor ratio ensuring personalized coaching for ages 6–18.',
        },
        {
          titleKm: 'សុវត្ថិភាព និងការការពារកុមារ',
          titleEn: 'Child-Safe Campus & Global Prep',
          descKm: 'ស្តង់ដារការពារកុមារ និងការត្រៀមប្រកួតប្រជែងអន្តរជាតិ',
          descEn: 'Strict child-protection standards and preparation for national & global STEM olympiads.',
        },
      ],
      order: 7,
      isVisible: true,
      status: 'published',
    },
    { sectionType: 'latest_news', title: { km: 'ព័ត៌មាន និងសមិទ្ធផលសិស្ស', en: 'Latest News & Student Achievements' }, order: 8, isVisible: true, status: 'published' },
    { sectionType: 'upcoming_events', title: { km: 'ព្រឹត្តិការណ៍ និងការប្រកួតនាពេលខាងមុខ', en: 'Upcoming STEM Events & Hackathons' }, order: 9, isVisible: true, status: 'published' },
    { sectionType: 'gallery', title: { km: 'កម្រងរូបភាពសកម្មភាព STEM & AI', en: 'Campus & Lab Gallery' }, order: 10, isVisible: true, status: 'published' },
    {
      sectionType: 'testimonials',
      title: { km: 'មតិរបស់មាតាបិតា និងសិស្ស', en: 'What Parents & Students Say' },
      items: [
        {
          name: 'Sopheaktra Meas',
          roleKm: 'មាតាបិតាសិស្សវគ្គ Robotics & Coding',
          roleEn: 'Parent of 11-Year-Old Robotics Student',
          quoteKm: 'កូនខ្ញុំចូលចិត្តរៀនរ៉ូបូត និងសរសេរកូដណាស់ ហើយគាត់ចេះគិតដោះស្រាយបញ្ហាបានល្អជាងមុន។',
          quoteEn: 'My son now spends his weekends building autonomous robots and Python games instead of passively watching videos.',
        },
        {
          name: 'Dara Vannak',
          roleKm: 'មាតាបិតាសិស្សវគ្គ IoT & AI',
          roleEn: 'Parent of 15-Year-Old IoT & AI Student',
          quoteKm: 'គ្រូបង្រៀនមានជំនាញច្បាស់លាស់ និងយកចិត្តទុកដាក់ខ្ពស់លើគម្រោង AI និង IoT របស់សិស្ស។',
          quoteEn: 'The instructors guide students step by step—my daughter built a working smart-irrigation IoT prototype this term.',
        },
      ],
      order: 11,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'contact_info',
      subtitle: { km: 'ទំនាក់ទំនង និងទស្សនកិច្ចសាលា', en: 'Admissions & Campus Tours' },
      title: { km: 'កក់ដំណើរទស្សនកិច្ចបន្ទប់ពិសោធន៍ STEM & AI', en: 'Book a Campus Tour or Enroll Today' },
      description: {
        km: 'សូមអញ្ជើញមកទស្សនកិច្ចបន្ទប់ពិសោធន៍រ៉ូបូត និង AI របស់យើងនៅក្រុងសៀមរាប ឬទាក់ទងក្រុមការងារចុះឈ្មោះសម្រាប់វគ្គសាកល្បងឥតគិតថ្លៃ។',
        en: 'Visit our Siem Reap campus for a guided STEM & AI lab tour and book a free trial placement session for your child (ages 6–18).',
      },
      ctaLabel: { km: 'ដាក់ពាក្យឥឡូវនេះ', en: 'Apply / Book Tour' },
      ctaUrl: '/admissions',
      order: 12,
      isVisible: true,
      status: 'published',
    },
    {
      sectionType: 'partners',
      subtitle: { km: 'ដៃគូសហការ និងការទទួលស្គាល់', en: 'Accreditations & Partners' },
      title: { km: 'ដៃគូអប់រំ និងស្ថាប័នទទួលស្គាល់', en: 'Our Accreditations & STEM Partners' },
      items: [
        { titleEn: 'MoEYS Cambodia', titleKm: 'ក្រសួងអប់រំ យុវជន និងកីឡា', imageUrl: '', url: '' },
        { titleEn: 'Cambridge International', titleKm: 'Cambridge International', imageUrl: '', url: '' },
        { titleEn: 'STEAM Education', titleKm: 'ការអប់រំ STEAM', imageUrl: '', url: '' },
        { titleEn: 'ENJOY AI Robotics', titleKm: 'ENJOY AI Robotics', imageUrl: '', url: '' },
        { titleEn: 'STEM Cambodia', titleKm: 'STEM Cambodia', imageUrl: '', url: '' },
      ],
      order: 13,
      isVisible: true,
      status: 'published',
    },
  ];
}

export async function seedMenusForRobotics(WebsiteMenu) {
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
    { label: { km: 'បន្ទប់ពិសោធន៍ STEM', en: 'STEM Labs & Facilities' }, location: 'header', parentId: aboutParent._id, linkType: 'custom', url: '/facilities', order: 5, status: 'published' },
  ]);

  const programsParent = await WebsiteMenu.create({
    label: { km: 'កម្មវិធីសិក្សា', en: 'Programs' },
    location: 'header',
    linkType: 'custom',
    url: '/programs',
    order: 3,
    status: 'published',
  });

  await WebsiteMenu.insertMany([
    { label: { km: 'កម្មវិធីសិក្សាទាំងអស់', en: 'All STEM & AI Programs' }, location: 'header', parentId: programsParent._id, linkType: 'custom', url: '/programs', order: 1, status: 'published' },
    { label: { km: 'Creative Coding', en: 'Creative Coding' }, location: 'header', parentId: programsParent._id, linkType: 'custom', url: '/programs/creative-coding', order: 2, status: 'published' },
    { label: { km: 'Robotics & Automation', en: 'Robotics & Automation' }, location: 'header', parentId: programsParent._id, linkType: 'custom', url: '/programs/robotics-automation', order: 3, status: 'published' },
    { label: { km: 'Smart Devices & IoT', en: 'Smart Devices & IoT' }, location: 'header', parentId: programsParent._id, linkType: 'custom', url: '/programs/smart-devices-iot', order: 4, status: 'published' },
    { label: { km: 'AI & Future Technologies', en: 'AI & Future Technologies' }, location: 'header', parentId: programsParent._id, linkType: 'custom', url: '/programs/ai-future-tech', order: 5, status: 'published' },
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
    { label: { km: 'ព័ត៌មានចុះឈ្មោះ', en: 'Admissions & Campus Tour' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/admissions', order: 1, status: 'published' },
    { label: { km: 'តម្លៃសិក្សា និងអាហារូបករណ៍', en: 'Tuition & Scholarships' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/tuition-fees', order: 2, status: 'published' },
    { label: { km: 'សំណួរញឹកញាប់', en: 'FAQ' }, location: 'header', parentId: admissionsParent._id, linkType: 'custom', url: '/faq', order: 3, status: 'published' },
  ]);

  const campusParent = await WebsiteMenu.create({
    label: { km: 'សកម្មភាពសាលា', en: 'Campus Life' },
    location: 'header',
    linkType: 'custom',
    url: '/news',
    order: 5,
    status: 'published',
  });

  await WebsiteMenu.insertMany([
    { label: { km: 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង', en: 'News & Announcements' }, location: 'header', parentId: campusParent._id, linkType: 'custom', url: '/news', order: 1, status: 'published' },
    { label: { km: 'ព្រឹត្តិការណ៍ និងការប្រកួត', en: 'Events & Competitions' }, location: 'header', parentId: campusParent._id, linkType: 'custom', url: '/events', order: 2, status: 'published' },
    { label: { km: 'កម្រងរូបភាព', en: 'Photo Gallery' }, location: 'header', parentId: campusParent._id, linkType: 'custom', url: '/gallery/photos', order: 3, status: 'published' },
    { label: { km: 'កម្រងវីដេអូ', en: 'Video Gallery' }, location: 'header', parentId: campusParent._id, linkType: 'custom', url: '/gallery/videos', order: 4, status: 'published' },
    { label: { km: 'ឯកសារសាលា', en: 'School Documents' }, location: 'header', parentId: campusParent._id, linkType: 'custom', url: '/documents', order: 5, status: 'published' },
  ]);

  await WebsiteMenu.create({
    label: { km: 'ឱកាសការងារ', en: 'Careers' },
    location: 'header',
    linkType: 'custom',
    url: '/careers',
    order: 6,
    status: 'published',
  });

  await WebsiteMenu.create({
    label: { km: 'ទំនាក់ទំនង', en: 'Contact' },
    location: 'header',
    linkType: 'custom',
    url: '/contact',
    order: 7,
    status: 'published',
  });

  await WebsiteMenu.insertMany([
    { label: { km: 'អំពីសាលារៀន', en: 'About Us' }, location: 'footer', linkType: 'custom', url: '/about', order: 1, status: 'published' },
    { label: { km: 'កម្មវិធីសិក្សា STEM & AI', en: 'STEM & AI Programs' }, location: 'footer', linkType: 'custom', url: '/programs', order: 2, status: 'published' },
    { label: { km: 'ការចុះឈ្មោះចូលរៀន', en: 'Admissions & Tours' }, location: 'footer', linkType: 'custom', url: '/admissions', order: 3, status: 'published' },
    { label: { km: 'តម្លៃសិក្សា', en: 'Tuition & Fees' }, location: 'footer', linkType: 'custom', url: '/tuition-fees', order: 4, status: 'published' },
    { label: { km: 'ទំនាក់ទំនង', en: 'Contact Us' }, location: 'footer', linkType: 'custom', url: '/contact', order: 5, status: 'published' },
  ]);

  await WebsiteMenu.insertMany([
    { label: { km: 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង', en: 'News & Announcements' }, location: 'footer_explore', linkType: 'custom', url: '/news', order: 1, status: 'published' },
    { label: { km: 'ព្រឹត្តិការណ៍ និងការប្រកួត', en: 'Events & Competitions' }, location: 'footer_explore', linkType: 'custom', url: '/events', order: 2, status: 'published' },
    { label: { km: 'គ្រូបង្រៀន និងបុគ្គលិក', en: 'Teachers & Staff' }, location: 'footer_explore', linkType: 'custom', url: '/teachers', order: 3, status: 'published' },
    { label: { km: 'កម្រងរូបភាព', en: 'Photo Gallery' }, location: 'footer_explore', linkType: 'custom', url: '/gallery/photos', order: 4, status: 'published' },
    { label: { km: 'ចូលផ្ទាំងគ្រប់គ្រង', en: 'Admin Portal' }, location: 'footer_explore', linkType: 'custom', url: '/admin/login', order: 5, status: 'published' },
  ]);

  void home;
}

export function buildRoboticsSeo() {
  return [
    {
      routeKey: 'home',
      metaTitle: {
        km: 'សាលារៀនរ៉ូបូតសៀមរាប | ការអប់រំ STEM, រ៉ូបូត និង AI (អាយុ ៦–១៨ ឆ្នាំ)',
        en: 'Siem Reap Robotics School | STEM, Robotics & AI Education (Ages 6–18)',
      },
      metaDescription: {
        km: 'សាលារៀនរ៉ូបូតសៀមរាប ផ្តល់ការអប់រំ STEM និង AI សម្រាប់កុមារអាយុ ៦–១៨ ឆ្នាំ តាមរយៈ Creative Coding, Robotics, IoT និង AI។',
        en: 'Siem Reap Robotics School provides hands-on STEM and AI education for children aged 6 to 18 through Creative Coding, Robotics & Automation, Smart Devices & IoT, and AI.',
      },
      keywords: ['Siem Reap Robotics School', 'STEM Cambodia', 'Robotics for Kids', 'AI Education', 'Creative Coding', 'IoT'],
    },
    {
      routeKey: 'news',
      metaTitle: { km: 'ព័ត៌មាន និងសេចក្តីជូនដំណឹង', en: 'News & Announcements' },
      metaDescription: {
        km: 'ព័ត៌មានថ្មីៗ សមិទ្ធផលសិស្ស និងសេចក្តីជូនដំណឹងផ្លូវការរបស់សាលា',
        en: 'Latest campus updates, student STEM achievements, and official school announcements.',
      },
    },
    {
      routeKey: 'events',
      metaTitle: { km: 'ព្រឹត្តិការណ៍ និងការប្រកួតសាលា', en: 'School Events & Competitions' },
      metaDescription: {
        km: 'កាលវិភាគព្រឹត្តិការណ៍ ការប្រកួតរ៉ូបូត និងសកម្មភាពសិស្ស',
        en: 'Upcoming STEM hackathons, robotics showcases, open houses, and parent workshops.',
      },
    },
    {
      routeKey: 'teachers',
      metaTitle: { km: 'គណៈគ្រប់គ្រង និងគ្រូបង្រៀន', en: 'Teachers & Academic Staff' },
      metaDescription: {
        km: 'ជួបជាមួយក្រុមគ្រូបង្រៀន STEM រ៉ូបូត និង AI ដែលមានជំនាញខ្ពស់របស់យើង',
        en: 'Meet our dedicated STEM, Robotics, IoT, and AI educators and leadership team.',
      },
    },
    {
      routeKey: 'gallery-photos',
      metaTitle: { km: 'កម្រងរូបភាពសកម្មភាពសិស្ស', en: 'Photo Gallery' },
      metaDescription: {
        km: 'រូបភាពសកម្មភាពសិក្សាក្នុងបន្ទប់ពិសោធន៍រ៉ូបូត និងសកម្មភាពសិស្ស',
        en: 'Moments from our robotics labs, coding workshops, and campus life.',
      },
    },
    {
      routeKey: 'gallery-videos',
      metaTitle: { km: 'កម្រងវីដេអូសាលា', en: 'Video Gallery' },
      metaDescription: {
        km: 'ទស្សនាវីដេអូណែនាំសាលា និងគម្រោងសិស្ស',
        en: 'Campus highlights, student robot demos, and STEM showcase videos.',
      },
    },
    {
      routeKey: 'documents',
      metaTitle: { km: 'ឯកសារ និងទម្រង់បែបបទសាលា', en: 'School Documents & Forms' },
      metaDescription: {
        km: 'ទាញយកសៀវភៅណែនាំ ប្រតិទិនសិក្សា និងទម្រង់បែបបទផ្សេងៗ',
        en: 'Download official school handbooks, STEM calendars, policies, and admission forms.',
      },
    },
  ];
}
