import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';

const app = createApp();

let mongod;
let adminToken;
let admissionsToken;

async function login(email, password) {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password });
  return res.body?.data?.accessToken;
}

describe('School Academics Management & Student Assignment', () => {
  beforeAll(async () => {
    mongod = await MongoMemoryServer.create();
    await mongoose.connect(mongod.getUri());
    await seedDatabase({ clearExisting: true });
    adminToken = await login('admin@cambodiaschool.edu.kh', 'Admin@123');
    admissionsToken = await login('admissions@cambodiaschool.edu.kh', 'Admission@123');
  }, 60000);

  afterAll(async () => {
    await mongoose.disconnect();
    if (mongod) await mongod.stop();
  });

  it('returns seeded academic options & overview', async () => {
    const ov = await request(app)
      .get('/api/v1/admin/school/academics/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(ov.status).toBe(200);
    expect(ov.body.data.academicYears).toBeGreaterThanOrEqual(2);
    expect(ov.body.data.shifts).toBeGreaterThanOrEqual(4);
    expect(ov.body.data.grades).toBeGreaterThanOrEqual(15);
    expect(ov.body.data.subjects).toBeGreaterThanOrEqual(8);
    expect(ov.body.data.classrooms).toBeGreaterThanOrEqual(5);
  });

  it('allows Admission Officer to read options but blocks master data creation', async () => {
    const readRes = await request(app)
      .get('/api/v1/admin/school/academics/options')
      .set('Authorization', `Bearer ${admissionsToken}`);
    expect(readRes.status).toBe(200);

    const writeRes = await request(app)
      .post('/api/v1/admin/school/shifts')
      .set('Authorization', `Bearer ${admissionsToken}`)
      .send({ code: 'evening', name: { en: 'Evening', km: 'វេនល្ងាច' } });
    expect(writeRes.status).toBe(403);
  });

  it('assigns academic year, grade, shift, classroom, and subjects to a student', async () => {
    const opt = await request(app)
      .get('/api/v1/admin/school/academics/options')
      .set('Authorization', `Bearer ${adminToken}`);
    const year = opt.body.data.academicYears[0];
    const grade = opt.body.data.grades[0];
    const shift = opt.body.data.shifts[0];
    const room = opt.body.data.classrooms[0];
    const subjIds = opt.body.data.subjects.slice(0, 2).map((s) => s._id);

    const created = await request(app)
      .post('/api/v1/admin/school/students')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        studentCode: 'STU-TEST-001',
        fullNameEn: 'Test Student',
        fullNameKm: 'សិស្សសាកល្បង',
        guardianName: 'Parent Test',
        guardianPhone: '012345678',
        gradeId: grade._id,
        academicYearId: year._id,
        shiftId: shift._id,
        classroomId: room._id,
        subjectIds: subjIds,
      });

    expect(created.status).toBe(201);
    expect(created.body.data.gradeLevel).toBe(grade.name.en);
    expect(created.body.data.academicYear).toBe(year.code);
    expect(created.body.data.studyShift).toBe(shift.code);
    expect(created.body.data.classroom).toBe(room.name.en);

    const roster = await request(app)
      .get(`/api/v1/admin/school/classrooms/${room._id}/students`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(roster.status).toBe(200);
    expect(roster.body.data.students.some((s) => s.studentCode === 'STU-TEST-001')).toBe(true);
  });
});
