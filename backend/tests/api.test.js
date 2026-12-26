import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';
import request from 'supertest';

process.env.JWT_SECRET = 'test_jwt_secret_cooperative_connect';
process.env.ADMIN_SETUP_KEY = 'test-admin-key';
process.env.NODE_ENV = 'test';

import app from '../src/app.js';
import { resetStore } from '../src/data/store.js';
import { DEMO_ACCOUNTS } from '../src/data/sampleData.js';

let customerToken;
let workerToken;
let societyToken;
let adminToken;
let workerId;
let electricianCategoryId;
let createdBookingId;

before(() => {
  resetStore();
});

describe('CooperativeConnect Database-Free Full API Integration Tests', () => {
  it('GET /api/health returns database-free JSON store status', async () => {
    const res = await request(app).get('/api/health');
    assert.equal(res.status, 200);
    assert.equal(res.body.success, true);
    assert.equal(res.body.storage.mode, 'json-store');
    assert.ok(res.body.storage.users >= 10);
  });

  it('POST /api/auth/register creates a new customer and blocks admin role on public route', async () => {
    const blocked = await request(app).post('/api/auth/register').send({
      name: 'Fake Admin',
      email: 'fakeadmin@test.com',
      password: 'Password@123',
      role: 'admin',
    });
    assert.equal(blocked.status, 400);

    const res = await request(app).post('/api/auth/register').send({
      name: 'New Test Customer',
      email: 'newcustomer@test.com',
      password: 'Password@123',
      role: 'customer',
      location: { city: 'Austin', area: 'Downtown' },
    });
    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.user.role, 'customer');
  });

  it('Logs in demo Customer, Worker, Society, and Admin accounts', async () => {
    const login = async (acct) => {
      const r = await request(app).post('/api/auth/login').send({
        email: acct.email,
        password: acct.password,
      });
      assert.equal(r.status, 200);
      return r.body.token;
    };

    customerToken = await login(DEMO_ACCOUNTS.customer);
    workerToken = await login(DEMO_ACCOUNTS.worker);
    societyToken = await login(DEMO_ACCOUNTS.society);
    adminToken = await login(DEMO_ACCOUNTS.admin);
    assert.ok(customerToken && workerToken && societyToken && adminToken);
  });

  it('Supports forgot-password and reset-password workflow', async () => {
    const forgot = await request(app)
      .post('/api/auth/forgot-password')
      .send({ email: 'newcustomer@test.com' });
    assert.equal(forgot.status, 200);
    assert.ok(forgot.body.resetToken);

    const reset = await request(app).post('/api/auth/reset-password').send({
      token: forgot.body.resetToken,
      newPassword: 'UpdatedPassword@123',
    });
    assert.equal(reset.status, 200);

    const relogin = await request(app).post('/api/auth/login').send({
      email: 'newcustomer@test.com',
      password: 'UpdatedPassword@123',
    });
    assert.equal(relogin.status, 200);
  });

  it('AI Worker Matching computes weighted compatibility scores from sample JSON store', async () => {
    const catRes = await request(app).get('/api/categories');
    assert.equal(catRes.status, 200);
    const electrician = catRes.body.categories.find((c) => c.name === 'Electrician');
    assert.ok(electrician);
    electricianCategoryId = electrician._id;

    const matchRes = await request(app)
      .post('/api/service-requests')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        categoryId: electricianCategoryId,
        title: 'Living Room Wiring Inspection',
        description: 'Need a certified electrician for flickering recessed lights.',
        requiredSkills: ['Electrician', 'Home Repair'],
        location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' },
        preferredDate: new Date(Date.now() + 86400000 * 2).toISOString(),
        preferredTimeSlot: '10:00 AM - 12:00 PM',
        budget: 100,
      });

    assert.equal(matchRes.status, 201);
    assert.ok(matchRes.body.matches.length > 0);
    const topMatch = matchRes.body.matches[0];
    assert.ok(topMatch.score > 50 && topMatch.score <= 100);
    assert.ok(topMatch.explanation.length > 10);
    assert.equal(topMatch.breakdown.skillsScore > 0, true);
    workerId = topMatch.worker._id;
  });

  it('Booking lifecycle from customer request -> worker accept -> completed -> review', async () => {
    const createRes = await request(app)
      .post('/api/bookings')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({
        workerId,
        categoryId: electricianCategoryId,
        title: 'Recessed Lighting Fix',
        description: 'Inspect living room dimmer circuit.',
        scheduledDate: new Date(Date.now() + 86400000).toISOString(),
        scheduledTimeSlot: '10:00 AM - 12:00 PM',
        location: { city: 'Austin', area: 'North Loop', address: '712 Duval St' },
        price: 96,
        allocationMethod: 'ai_match',
        matchScore: 95,
      });
    assert.equal(createRes.status, 201);
    createdBookingId = createRes.body.booking._id;

    const prematureReview = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: createdBookingId, rating: 5, comment: 'Too early' });
    assert.equal(prematureReview.status, 400);

    const acceptRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'accepted' });
    assert.equal(acceptRes.status, 200);

    const completeRes = await request(app)
      .patch(`/api/bookings/${createdBookingId}/status`)
      .set('Authorization', `Bearer ${workerToken}`)
      .send({ status: 'completed' });
    assert.equal(completeRes.status, 200);
    assert.equal(completeRes.body.booking.status, 'completed');

    const reviewRes = await request(app)
      .post('/api/reviews')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ bookingId: createdBookingId, rating: 5, comment: 'Excellent and safe electrical repair!' });
    assert.equal(reviewRes.status, 201);
  });

  it('Cooperative Society fair allocation ranks workers and assigns requests', async () => {
    const fairRes = await request(app)
      .get('/api/societies/me/fair-allocation?skill=Electrician&city=Austin')
      .set('Authorization', `Bearer ${societyToken}`);
    assert.equal(fairRes.status, 200);
    assert.ok(fairRes.body.rankedWorkers.length > 0);
  });

  it('Admin overview and AI demand forecasting return aggregated sample data', async () => {
    const overview = await request(app)
      .get('/api/admin/overview')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(overview.status, 200);
    assert.ok(overview.body.stats.totalUsers >= 10);

    const forecast = await request(app)
      .get('/api/admin/forecast')
      .set('Authorization', `Bearer ${adminToken}`);
    assert.equal(forecast.status, 200);
    assert.equal(forecast.body.forecast.sufficientData, true);
    assert.ok(forecast.body.forecast.popularCategories.length > 0);
    assert.ok(forecast.body.forecast.planningSuggestions.length > 0);
  });
});
