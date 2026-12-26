import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { scoreWorkerForRequest, MATCH_WEIGHTS } from '../src/services/aiMatchingService.js';
import { signToken, verifyToken } from '../src/utils/jwt.js';

describe('AI Worker Matching Engine Unit Tests', () => {
  it('Weights sum to exactly 100', () => {
    const sum = Object.values(MATCH_WEIGHTS).reduce((a, b) => a + b, 0);
    assert.equal(sum, 100);
  });

  it('Ranks a high-skill, nearby, available, low-workload worker above a distant busy worker', () => {
    const request = {
      categoryName: 'Electrician',
      requiredSkills: ['Electrician', 'Home Repair'],
      location: { city: 'Austin', area: 'North Loop' },
      preferredDate: new Date().toISOString(),
    };

    const idealWorker = {
      skills: ['Electrician', 'Home Repair', 'Smart Home Setup'],
      location: { city: 'Austin', area: 'North Loop' },
      availability: 'available',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      experienceYears: 9,
      ratingAverage: 4.9,
      totalReviews: 12,
      activeJobsCount: 0,
    };

    const distantBusyWorker = {
      skills: ['Electrician'],
      location: { city: 'Denver', area: 'Downtown' },
      availability: 'busy',
      availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
      experienceYears: 2,
      ratingAverage: 3.5,
      totalReviews: 4,
      activeJobsCount: 3,
    };

    const idealResult = scoreWorkerForRequest(idealWorker, request);
    const distantResult = scoreWorkerForRequest(distantBusyWorker, request);

    assert.ok(idealResult.score > 85);
    assert.ok(distantResult.score < 50);
    assert.ok(idealResult.score > distantResult.score);
    assert.ok(idealResult.explanation.includes('Austin'));
  });

  it('Signs and verifies JWT tokens properly', () => {
    process.env.JWT_SECRET = 'unit_test_secret';
    const token = signToken('507f1f77bcf86cd799439011', 'worker');
    const decoded = verifyToken(token);
    assert.equal(decoded.id, '507f1f77bcf86cd799439011');
    assert.equal(decoded.role, 'worker');
  });
});
