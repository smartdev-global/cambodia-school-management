import { describe, test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { seedDatabase } from '../src/seeds/seedData.js';
import { clearAllCache } from '../src/config/cache.js';
import { AuditLog, Role, User } from '../src/models/index.js';

let mongoServer;
let app;
let adminToken;
let authorToken;

describe('Security Hardening & Penetration Regression Tests', () => {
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

  test('NoSQL operator injection in query params is blocked', async () => {
    const res = await request(app).get('/api/v1/public/contents?type[$ne]=nonexistent');
    assert.equal(res.status, 200);

    const adminRes = await request(app)
      .get('/api/v1/admin/website/pages?status[$ne]=published')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(adminRes.status, 200);
  });

  test('ReDoS regex characters in search query are safely escaped', async () => {
    const res = await request(app).get('/api/v1/public/contents?search=(a%2B)%2B%24%5B%5D');
    assert.equal(res.status, 200);
    assert.equal(Array.isArray(res.body.data), true);
  });

  test('Mass assignment of protected internal fields is stripped', async () => {
    const res = await request(app)
      .post('/api/v1/admin/website/categories')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        name: { en: 'Security Test Cat', km: 'ប្រភេទសាកល្បង' },
        deletedAt: '2020-01-01T00:00:00.000Z',
        isSystem: true,
        tokenVersion: 999,
      });

    assert.equal(res.status, 201);
    assert.equal(res.body.data.deletedAt, null);
    assert.equal(res.body.data.isSystem, undefined);
  });

  test('File upload rejects spoofed MIME types via magic-byte inspection', async () => {
    const fakePng = Buffer.from('<script>alert("xss")</script>', 'utf8');
    const res = await request(app)
      .post('/api/v1/admin/website/media/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', fakePng, { filename: 'evil.png', contentType: 'image/png' });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /does not match/i);
  });

  test('File upload accepts valid PNG magic bytes and returns 201', async () => {
    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
      0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    ]);
    const res = await request(app)
      .post('/api/v1/admin/website/media/upload')
      .set('Authorization', `Bearer ${adminToken}`)
      .attach('file', validPng, { filename: 'valid.png', contentType: 'image/png' });

    assert.equal(res.status, 201);
    if (res.body.data?.url) {
      const filename = res.body.data.url.split('/').pop();
      const uploadedPath = `uploads/${filename}`;
      if (fs.existsSync(uploadedPath)) fs.unlinkSync(uploadedPath);
    }
  });

  test('RBAC prevents editing super-admin role and enforces least privilege', async () => {
    const superRole = await Role.findOne({ slug: 'super-admin' }).lean();
    assert.ok(superRole);

    const editSuperRes = await request(app)
      .put(`/api/v1/admin/rbac/roles/${superRole._id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ permissions: [] });
    assert.equal(editSuperRes.status, 403);

    const authorRbacRes = await request(app)
      .get('/api/v1/admin/rbac/users')
      .set('Authorization', `Bearer ${authorToken}`);
    assert.equal(authorRbacRes.status, 403);
  });

  test('Weak password rejected and logout revokes existing JWT immediately', async () => {
    const weakUserRes = await request(app)
      .post('/api/v1/admin/rbac/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Weak User',
        email: 'weak@cambodiaschool.edu.kh',
        password: '123',
        role: (await Role.findOne({ slug: 'content-author' }))._id,
      });
    assert.equal(weakUserRes.status, 400);

    const loginRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'author@cambodiaschool.edu.kh', password: 'Author@123' });
    assert.equal(loginRes.status, 200);
    const sessionToken = loginRes.body.data.accessToken;

    const logoutRes = await request(app)
      .post('/api/v1/auth/logout')
      .set('Authorization', `Bearer ${sessionToken}`);
    assert.equal(logoutRes.status, 200);

    const afterLogoutRes = await request(app)
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${sessionToken}`);
    assert.equal(afterLogoutRes.status, 401);
  });

  test('Repeated failed logins trigger account lockout and audit logging', async () => {
    const targetEmail = 'locktest@cambodiaschool.edu.kh';
    const role = await Role.findOne({ slug: 'content-author' }).lean();
    await request(app)
      .post('/api/v1/admin/rbac/users')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        fullName: 'Lock Test User',
        email: targetEmail,
        password: 'Strong@123',
        role: String(role._id),
      });

    for (let i = 0; i < 4; i += 1) {
      const failRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: targetEmail, password: 'WrongPassword@1' });
      assert.equal(failRes.status, 401);
    }

    const fifthRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: targetEmail, password: 'WrongPassword@1' });
    assert.equal(fifthRes.status, 423);

    const auditCount = await AuditLog.countDocuments({ userEmail: targetEmail, action: { $in: ['LOGIN_FAILED', 'ACCOUNT_LOCKED'] } });
    assert.ok(auditCount >= 5);

    // Confirm valid password is also blocked while locked
    const lockedValidRes = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: targetEmail, password: 'Strong@123' });
    assert.equal(lockedValidRes.status, 423);

    await User.deleteOne({ email: targetEmail });
  });
});
