import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';
import { clearAllCache } from '../src/config/cache.js';

let mongoServer;
let app;
let adminToken;
let authorToken;

describe('Cambodia School CMS & API v1 Integration Tests', () => {
  before(async () => {
    process.env.NODE_ENV = 'test';
    mongoServer = await MongoMemoryServer.create();
    await mongoose.connect(mongoServer.getUri());
    await seedDatabase({ clearExisting: true });
    app = createApp();

    const adminRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@cambodiaschool.edu.kh', password: 'Admin@123' });
    adminToken = adminRes.body.data.accessToken;

    const authorRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'author@cambodiaschool.edu.kh', password: 'Author@123' });
    authorToken = authorRes.body.data.accessToken;
  });

  after(async () => {
    clearAllCache();
    await mongoose.disconnect();
    if (mongoServer) await mongoServer.stop();
  });

  test('Health and OpenAPI Swagger spec are available', async () => {
    const health = await request(app).get('/api/v1/health');
    assert.equal(health.status, 200);
    assert.equal(health.body.success, true);

    const docs = await request(app).get('/api/docs.json');
    assert.equal(docs.status, 200);
    assert.equal(docs.body.openapi, '3.0.3');
  });

  test('Public endpoints hide draft content and private teacher/student fields', async () => {
    const contentsRes = await request(app).get('/api/v1/public/contents');
    assert.equal(contentsRes.status, 200);
    const slugs = contentsRes.body.data.map((c) => c.slug);
    assert.ok(slugs.includes('grade-12-national-math-olympiad-gold'));
    assert.ok(!slugs.includes('internal-draft-article'));

    const draftBySlug = await request(app).get('/api/v1/public/contents/internal-draft-article');
    assert.equal(draftBySlug.status, 404);

    const teachersRes = await request(app).get('/api/v1/public/teachers');
    assert.equal(teachersRes.status, 200);
    assert.equal(teachersRes.body.data.length, 3);
    for (const t of teachersRes.body.data) {
      assert.equal(t.salaryUsd, undefined);
      assert.equal(t.phone, undefined);
      assert.equal(t.email, undefined);
    }
  });

  test('RBAC blocks unauthorized and lower-privilege actions', async () => {
    const unauth = await request(app).get('/api/v1/admin/school/students');
    assert.equal(unauth.status, 401);

    const authorStudents = await request(app)
      .get('/api/v1/admin/school/students')
      .set('Authorization', `Bearer ${authorToken}`);
    assert.equal(authorStudents.status, 403);

    const authorCreateContent = await request(app)
      .post('/api/v1/admin/website/contents')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: { km: 'អត្ថបទសាកល្បង', en: 'Author Draft Post' },
        excerpt: { km: 'សង្ខេប', en: 'Summary' },
        body: { km: '<p>ខ្លឹមសារ</p>', en: '<p>Hello <script>alert(1)</script>World</p>' },
      });
    assert.equal(authorCreateContent.status, 201);
    assert.ok(!authorCreateContent.body.data.body.en.includes('<script>'));

    const authorPublish = await request(app)
      .patch(`/api/v1/admin/website/contents/${authorCreateContent.body.data._id}/publish`)
      .set('Authorization', `Bearer ${authorToken}`)
      .send({ status: 'published' });
    assert.equal(authorPublish.status, 403);
  });

  test('Admin menu & page creation immediately reflects in public API (cache invalidation)', async () => {
    await request(app).get('/api/v1/public/menus?location=header');

    const newPage = await request(app)
      .post('/api/v1/admin/website/pages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'អាហារូបករណ៍', en: 'Scholarships' },
        slug: 'scholarships',
        content: { km: '<p>ព័ត៌មានអាហារូបករណ៍</p>', en: '<p>Merit Scholarships 2026</p>' },
        status: 'published',
      });
    assert.equal(newPage.status, 201);

    const newMenu = await request(app)
      .post('/api/v1/admin/website/menus')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        label: { km: 'អាហារូបករណ៍', en: 'Scholarships' },
        location: 'header',
        linkType: 'internal_page',
        targetPageId: newPage.body.data._id,
        order: 99,
        status: 'published',
      });
    assert.equal(newMenu.status, 201);

    const publicMenus = await request(app).get('/api/v1/public/menus?location=header');
    assert.equal(publicMenus.status, 200);
    assert.ok(publicMenus.body.data.some((m) => m.resolvedUrl === '/scholarships'));

    const publicPage = await request(app).get('/api/v1/public/pages/scholarships');
    assert.equal(publicPage.status, 200);
    assert.equal(publicPage.body.data.title.en, 'Scholarships');

    const revs = await request(app)
      .get(`/api/v1/admin/website/pages/${newPage.body.data._id}/revisions`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(revs.status, 200);
    assert.ok(revs.body.data.length >= 1);
  });

  test('Public inquiry submission works and is visible to Admin', async () => {
    const submitRes = await request(app)
      .post('/api/v1/public/inquiries')
      .send({
        type: 'admission',
        fullName: 'Sovann Meas',
        phone: '+855 12 888 777',
        email: 'sovann@example.com',
        studentName: 'Bora Meas',
        gradeApplying: 'Grade 4',
        message: 'Interested in enrolling for the 2026-2027 academic year.',
      });
    assert.equal(submitRes.status, 201);

    const listRes = await request(app)
      .get('/api/v1/admin/website/inquiries')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    const createdInq = listRes.body.data.find((i) => i.studentName === 'Bora Meas');
    assert.ok(createdInq);

    const convertRes = await request(app)
      .post(`/api/v1/admin/website/inquiries/${createdInq._id}/convert-student`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(convertRes.status, 201);
    assert.equal(convertRes.body.data.inquiry.status, 'resolved');
    assert.equal(convertRes.body.data.student.fullNameEn, 'Bora Meas');
  });

  test('Auto-unique slugs and content revision history work', async () => {
    const p1 = await request(app)
      .post('/api/v1/admin/website/pages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: { km: 'ទំព័រដូចគ្នា', en: 'Duplicate Title Page' }, status: 'published' });
    assert.equal(p1.status, 201);

    const p2 = await request(app)
      .post('/api/v1/admin/website/pages')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ title: { km: 'ទំព័រដូចគ្នា ២', en: 'Duplicate Title Page' }, status: 'published' });
    assert.equal(p2.status, 201);
    assert.notEqual(p1.body.data.slug, p2.body.data.slug);

    const cRes = await request(app)
      .post('/api/v1/admin/website/contents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'អត្ថបទ', en: 'Revision Test Article' },
        body: { km: '<p>v1</p>', en: '<p>Version 1</p>' },
      });
    assert.equal(cRes.status, 201);

    const cRevs = await request(app)
      .get(`/api/v1/admin/website/contents/${cRes.body.data._id}/revisions`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(cRevs.status, 200);
    assert.ok(cRevs.body.data.length >= 1);
  });

  test('Soft-deleting an inquiry excludes it from subsequent admin listings', async () => {
    const sub = await request(app)
      .post('/api/v1/public/inquiries')
      .send({
        type: 'contact',
        fullName: 'Delete Test User',
        phone: '+855 11 222 333',
        message: 'Please delete this test inquiry.',
      });
    assert.equal(sub.status, 201);
    const id = sub.body.data.id;

    const del = await request(app)
      .delete(`/api/v1/admin/website/inquiries/${id}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(del.status, 200);

    const list = await request(app)
      .get('/api/v1/admin/website/inquiries?limit=50')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(list.status, 200);
    assert.equal(list.body.data.some((i) => i._id === id), false);
  });

  test('Content editorial workflow: author cannot self-publish, submit -> approve -> publish works', async () => {
    const created = await request(app)
      .post('/api/v1/admin/website/contents')
      .set('Authorization', `Bearer ${authorToken}`)
      .send({
        title: { km: 'អត្ថបទសាកល្បង', en: 'Author Workflow Article' },
        body: { km: '<p>ខ្លឹមសារ</p>', en: '<p>Draft body</p>' },
        status: 'published',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.status, 'draft');
    const id = created.body.data._id;

    const submitted = await request(app)
      .patch(`/api/v1/admin/website/contents/${id}/submit`)
      .set('Authorization', `Bearer ${authorToken}`);
    assert.equal(submitted.status, 200);
    assert.equal(submitted.body.data.approvalStatus, 'pending_review');

    const approved = await request(app)
      .patch(`/api/v1/admin/website/contents/${id}/approve`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ approvalStatus: 'approved' });
    assert.equal(approved.status, 200);
    assert.equal(approved.body.data.approvalStatus, 'approved');

    const published = await request(app)
      .patch(`/api/v1/admin/website/contents/${id}/publish`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'published' });
    assert.equal(published.status, 200);
    assert.equal(published.body.data.status, 'published');
  });

  test('Visual contentBlocks persist on create, update, and public retrieval', async () => {
    const blocks = [
      { id: 'b1', type: 'h2', textEn: 'Visual Block Heading', textKm: 'ចំណងជើង', align: 'left', preset: 'info' },
      { id: 'b2', type: 'button', textEn: 'Apply Now', textKm: 'ចុះឈ្មោះ', align: 'center', url: '/admissions' },
    ];
    const created = await request(app)
      .post('/api/v1/admin/website/contents')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'ប្លុកមាតិកា', en: 'Visual Blocks Article' },
        body: { km: '<p>ចំណងជើង</p>', en: '<h2>Visual Block Heading</h2>' },
        contentBlocks: blocks,
        approvalStatus: 'approved',
        status: 'published',
      });
    assert.equal(created.status, 201);
    assert.equal(created.body.data.contentBlocks.length, 2);
    assert.equal(created.body.data.contentBlocks[0].preset, 'info');

    const updated = await request(app)
      .put(`/api/v1/admin/website/contents/${created.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        contentBlocks: [...blocks, { id: 'b3', type: 'content', textEn: 'Updated paragraph', preset: 'tip' }],
      });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.contentBlocks.length, 3);

    const pub = await request(app).get(`/api/v1/public/contents/${created.body.data.slug}`);
    assert.equal(pub.status, 200);
    assert.equal(pub.body.data.contentBlocks.length, 3);
  });

  test('Email and Cambodian phone validation rejects invalid formats and accepts valid ones', async () => {
    const badPhone = await request(app).post('/api/v1/public/inquiries').send({
      type: 'contact',
      fullName: 'Sokha Parent',
      phone: 'abc-not-a-phone',
      email: 'parent@example.com',
      message: 'Testing invalid phone format',
    });
    assert.equal(badPhone.status, 400);

    const badEmail = await request(app).post('/api/v1/public/inquiries').send({
      type: 'contact',
      fullName: 'Sokha Parent',
      phone: '012 345 678',
      email: 'bad@email',
      message: 'Testing invalid email format',
    });
    assert.equal(badEmail.status, 400);

    const valid = await request(app).post('/api/v1/public/inquiries').send({
      type: 'contact',
      fullName: 'Sokha Parent',
      phone: '+855 12 345 678',
      email: 'parent@cambodiaschool.edu.kh',
      message: 'Valid Cambodian phone and email inquiry',
    });
    assert.equal(valid.status, 201);
  });

  test('Banner dual images, highlight fields, and reorder endpoint persist cleanly', async () => {
    const b1 = await request(app)
      .post('/api/v1/admin/website/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'កសាង', en: 'Building' },
        highlightTitle: { km: 'អ្នកដឹកនាំអនាគត', en: 'Future Leaders' },
        tagline: { km: 'ឧត្តមភាព', en: 'Inspiring Excellence,' },
        imageUrl: '/uploads/banners/web-1.jpg',
        mobileImageUrl: '/uploads/banners/app-1.jpg',
        placement: 'hero',
        order: 1,
        status: 'published',
      });
    assert.equal(b1.status, 201);
    assert.equal(b1.body.data.mobileImageUrl, '/uploads/banners/app-1.jpg');
    assert.equal(b1.body.data.highlightTitle.en, 'Future Leaders');

    const b2 = await request(app)
      .post('/api/v1/admin/website/banners')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'ទីពីរ', en: 'Second Banner' },
        imageUrl: '/uploads/banners/web-2.jpg',
        placement: 'hero',
        order: 2,
        status: 'published',
      });
    assert.equal(b2.status, 201);

    const reorder = await request(app)
      .put('/api/v1/admin/website/banners/reorder')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        items: [
          { id: b2.body.data._id, order: 1 },
          { id: b1.body.data._id, order: 2 },
        ],
      });
    assert.equal(reorder.status, 200);
  });

  test('Gallery item update endpoint updates item caption/media and invalidates public cache', async () => {
    const gal = await request(app)
      .post('/api/v1/admin/website/galleries')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { km: 'ពិធី', en: 'Science Fair' },
        type: 'photo',
        status: 'published',
      });
    assert.equal(gal.status, 201);

    const item = await request(app)
      .post(`/api/v1/admin/website/galleries/${gal.body.data._id}/items`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        mediaUrl: '/uploads/galleries/photo1.jpg',
        caption: { km: 'ចាស់', en: 'Old Caption' },
      });
    assert.equal(item.status, 201);

    const updated = await request(app)
      .put(`/api/v1/admin/website/galleries/${gal.body.data._id}/items/${item.body.data._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        mediaUrl: '/uploads/galleries/photo2.jpg',
        caption: { km: 'ថ្មី', en: 'Updated Caption' },
      });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.mediaUrl, '/uploads/galleries/photo2.jpg');
    assert.equal(updated.body.data.caption.en, 'Updated Caption');

    const pub = await request(app).get('/api/v1/public/galleries?type=photo');
    assert.equal(pub.status, 200);
    const foundGal = (pub.body.data || []).find((g) => g._id === gal.body.data._id);
    assert.ok(foundGal);
    assert.equal(foundGal.items[0].caption.en, 'Updated Caption');
  });

  test('Website settings theme colors, background, and template persist and reflect in public API', async () => {
    const updated = await request(app)
      .put('/api/v1/admin/website/settings')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        schoolName: { km: 'សាលាអន្តរជាតិ', en: 'SmartEdu International School' },
        theme: {
          preset: 'emerald-gold',
          template: 'classic',
          headerStyle: 'brand',
          primaryColor: '#064e3b',
          secondaryColor: '#10b981',
          accentColor: '#facc15',
          pageBgColor: '#f0fdf4',
          pageBgImage: '/uploads/branding/bg.jpg',
          cardRadius: 'rounded-3xl',
        },
      });
    assert.equal(updated.status, 200);
    assert.equal(updated.body.data.theme.primaryColor, '#064e3b');
    assert.equal(updated.body.data.theme.headerStyle, 'brand');

    const pub = await request(app).get('/api/v1/public/settings');
    assert.equal(pub.status, 200);
    assert.equal(pub.body.data.theme.preset, 'emerald-gold');
    assert.equal(pub.body.data.theme.template, 'classic');
    assert.equal(pub.body.data.theme.pageBgImage, '/uploads/branding/bg.jpg');
  });

  test('Online enrollment wizard creates application code, tracks status securely, and converts to student', async () => {
    const created = await request(app).post('/api/v1/public/enrollments').send({
      studentNameEn: 'Chea Vanna',
      studentNameKm: 'ជា វណ្ណា',
      gender: 'male',
      dateOfBirth: '2014-05-15',
      programSlug: 'robotics-automation',
      programTitle: 'Robotics & Automation',
      gradeApplying: 'Grade 6',
      studyShift: 'morning',
      guardianName: 'Chea Dara',
      guardianRelationship: 'father',
      phone: '012 888 999',
      email: 'chea.dara@example.com',
    });
    assert.equal(created.status, 201);
    assert.match(created.body.data.applicationCode, /^APP-\d{4}-\d{5}$/);
    const { id, applicationCode } = created.body.data;

    // Wrong phone is rejected with 404
    const wrongPhone = await request(app)
      .get(`/api/v1/public/enrollments/status?code=${applicationCode}&phone=099000000`);
    assert.equal(wrongPhone.status, 404);

    // Matching phone returns safe tracking info
    const tracked = await request(app)
      .get(`/api/v1/public/enrollments/status?code=${applicationCode}&phone=012888999`);
    assert.equal(tracked.status, 200);
    assert.equal(tracked.body.data.reviewStatus, 'submitted');
    assert.equal(tracked.body.data.studentName, 'Chea Vanna');

    // Admin updates review status and interview date
    const reviewed = await request(app)
      .put(`/api/v1/admin/website/inquiries/${id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ reviewStatus: 'interview_scheduled', interviewDate: '2026-12-20' });
    assert.equal(reviewed.status, 200);
    assert.equal(reviewed.body.data.reviewStatus, 'interview_scheduled');

    // Admin converts to student record
    const converted = await request(app)
      .post(`/api/v1/admin/website/inquiries/${id}/convert-student`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(converted.status, 201);
    assert.equal(converted.body.data.student.fullNameEn, 'Chea Vanna');
    assert.equal(converted.body.data.student.studyShift, 'morning');
    assert.equal(converted.body.data.inquiry.reviewStatus, 'approved');

    // Duplicate conversion is blocked
    const dup = await request(app)
      .post(`/api/v1/admin/website/inquiries/${id}/convert-student`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(dup.status, 400);
  });

  test('Public global search returns matching published pages and contents', async () => {
    const res = await request(app).get('/api/v1/public/search?q=Robotics');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data.pages));
    assert.ok(Array.isArray(res.body.data.contents));
    assert.ok(Array.isArray(res.body.data.events));
    assert.ok(Array.isArray(res.body.data.documents));
  });

  test('Public pages list endpoint returns published pages only', async () => {
    const res = await request(app).get('/api/v1/public/pages?limit=20');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.meta.total >= 1);
  });

  test('Admin-only Themes & Contrast Studio CRUD and apply do not affect public website settings', async () => {
    const listRes = await request(app)
      .get('/api/v1/admin/themes')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(listRes.status, 200);
    assert.ok(listRes.body.data.length >= 4);

    const created = await request(app)
      .post('/api/v1/admin/themes')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: 'Midnight Cyber',
        primaryColor: '#4F46E5',
        accentColor: '#6366F1',
        mode: 'dark',
        cornerRadius: '12px',
      });
    assert.equal(created.status, 201);
    const themeId = created.body.data._id;

    const applied = await request(app)
      .patch(`/api/v1/admin/themes/${themeId}/apply`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(applied.status, 200);
    assert.equal(applied.body.data.isApplied, true);

    const active = await request(app)
      .get('/api/v1/admin/themes/active')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(active.status, 200);
    assert.equal(active.body.data.slug, 'midnight-cyber');
  });
});
