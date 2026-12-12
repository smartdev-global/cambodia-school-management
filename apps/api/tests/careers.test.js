import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';

let mongod;
let app;
let adminToken;
let authorToken;

describe('Careers Management (Tech Teacher Recruitment) Tests', () => {
  before(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });
    app = createApp();

    const adminLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin@cambodiaschool.edu.kh', password: 'Admin@123' });
    adminToken = adminLogin.body.data.accessToken;

    const authorLogin = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'author@cambodiaschool.edu.kh', password: 'Author@123' });
    authorToken = authorLogin.body.data.accessToken;
  });

  after(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('Public careers endpoint lists seeded published tech teacher jobs', async () => {
    const res = await request(app).get('/api/v1/public/careers');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.body.data));
    assert.ok(res.body.data.length >= 3);
  });

  it('RBAC blocks unauthorized role from managing careers', async () => {
    const res = await request(app)
      .get('/api/v1/admin/school/careers/jobs')
      .set('Authorization', `Bearer ${authorToken}`);
    assert.equal(res.status, 403);
  });

  it('Admin creates job -> candidate applies -> tracks status -> converts to TeacherStaff', async () => {
    const createJobRes = await request(app)
      .post('/api/v1/admin/school/careers/jobs')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        title: { en: 'AI & Embedded Systems Teacher', km: 'គ្រូបង្រៀន AI និង Embedded' },
        department: 'coding_ai',
        employmentType: 'full_time',
        techStack: ['Python', 'ESP32', 'TensorFlow'],
        openings: 2,
        status: 'published',
      });
    assert.equal(createJobRes.status, 201);
    const jobSlug = createJobRes.body.data.slug;

    const applyRes = await request(app)
      .post(`/api/v1/public/careers/${jobSlug}/apply`)
      .send({
        fullName: 'Sokha Tech',
        email: 'sokha.tech@example.com',
        phone: '+855 12 888 999',
        specialization: 'Embedded AI & Robotics',
        yearsOfExperience: 4,
        skills: ['Python', 'ESP32', 'Arduino'],
        portfolioUrl: 'https://github.com/sokha-tech',
        coverLetter: 'Excited to teach STEM and AI!',
      });
    assert.equal(applyRes.status, 201);
    const appCode = applyRes.body.data.applicationCode;
    assert.ok(appCode.startsWith('JOB-'));

    const statusRes = await request(app).get(
      `/api/v1/public/careers/applications/status?code=${appCode}&contact=sokha.tech@example.com`
    );
    assert.equal(statusRes.status, 200);
    assert.equal(statusRes.body.data.status, 'submitted');

    const appsList = await request(app)
      .get(`/api/v1/admin/school/careers/applications?q=${appCode}`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(appsList.status, 200);
    assert.equal(appsList.body.data.length, 1);
    const appId = appsList.body.data[0]._id;

    const convertRes = await request(app)
      .post(`/api/v1/admin/school/careers/applications/${appId}/convert-teacher`)
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(convertRes.status, 201);
    assert.equal(convertRes.body.data.application.status, 'hired');
    assert.ok(convertRes.body.data.teacher.staffCode.startsWith('TCH-'));
  });
});
