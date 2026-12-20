const request = require('supertest');
const app = require('../server');

describe('BloodLink API', () => {
  test('health endpoint is available', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('ok');
  });

  test('protected dashboard requires authentication', async () => {
    const response = await request(app).get('/api/dashboard');
    expect(response.status).toBe(401);
  });
});
