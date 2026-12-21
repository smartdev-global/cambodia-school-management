import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';

const app = createApp();

let mongod;
let adminToken;

async function login(email, password) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body?.data?.accessToken;
}

describe('School Operations (Branches, Attendance, Certificates, Promotions)', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });
    adminToken = await login('admin@cambodiaschool.edu.kh', 'Admin@123');
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('lists seeded branches and calculates promotion discounts', async () => {
    const brRes = await request(app)
      .get('/api/v1/admin/school/branches')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(brRes.status).toBe(200);
    expect(brRes.body.data.length).toBeGreaterThanOrEqual(2);

    const calcRes = await request(app)
      .post('/api/v1/admin/school/promotions/calculate')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ code: 'EARLY2027', baseTuitionUsd: 1000 });
    expect(calcRes.status).toBe(200);
    expect(calcRes.body.data.discountAmountUsd).toBe(100);
    expect(calcRes.body.data.finalTuitionFeeUsd).toBe(900);
  });

  it('saves bulk attendance and returns monthly report', async () => {
    const stRes = await request(app)
      .get('/api/v1/admin/school/students')
      .set('Authorization', `Bearer ${adminToken}`);
    const student = stRes.body.data[0];
    if (!student) return;

    const saveRes = await request(app)
      .post('/api/v1/admin/school/attendance/bulk')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        date: '2026-12-13',
        records: [{ studentId: student._id, status: 'present', note: 'On time' }],
      });
    expect(saveRes.status).toBe(200);

    const repRes = await request(app)
      .get('/api/v1/admin/school/attendance/report?month=2026-12')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(repRes.status).toBe(200);
    expect(repRes.body.data.rows.some((r) => String(r.studentId) === String(student._id))).toBe(true);
  });

  it('issues and revokes a student certificate', async () => {
    const stRes = await request(app)
      .get('/api/v1/admin/school/students')
      .set('Authorization', `Bearer ${adminToken}`);
    const student = stRes.body.data[0];
    if (!student) return;

    const certRes = await request(app)
      .post('/api/v1/admin/school/certificates')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studentId: student._id,
        type: 'stem_robotics',
        title: { en: 'Robotics Completion', km: 'វិញ្ញាបនបត្ររ៉ូបូត' },
      });
    expect(certRes.status).toBe(201);
    expect(certRes.body.data.certificateCode).toMatch(/^CERT-/);

    const revokeRes = await request(app)
      .patch(`/api/v1/admin/school/certificates/${certRes.body.data._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: 'revoked' });
    expect(revokeRes.status).toBe(200);
    expect(revokeRes.body.data.status).toBe('revoked');
  });
});
