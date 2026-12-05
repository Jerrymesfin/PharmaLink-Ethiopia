import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ApiError } from '../src/utils/ApiError.js';
import { errorHandler } from '../src/middleware/errorHandler.js';

process.env.NODE_ENV = 'test';

test('GET /api/health reports database availability', async () => {
  const response = await request(createApp()).get('/api/health');
  assert.equal(response.status, response.body.database === 'connected' ? 200 : 500);
  if (response.status === 200) {
    assert.deepEqual(response.body, { status: 'ok', database: 'connected' });
  }
});

test('security headers and restricted CORS are applied', async () => {
  const response = await request(createApp())
    .get('/api/health')
    .set('Origin', 'https://untrusted.example');
  assert.equal(response.headers['x-content-type-options'], 'nosniff');
  assert.equal(response.headers['x-frame-options'], 'SAMEORIGIN');
  assert.equal(response.headers['access-control-allow-origin'], 'http://localhost:5173');
});

test('unknown API routes return a JSON 404', async () => {
  const response = await request(createApp()).get('/api/missing');
  assert.equal(response.status, 404);
  assert.match(response.body.error.message, /Route not found/);
});

test('malformed JSON returns a safe 400', async () => {
  const response = await request(createApp())
    .post('/api/missing')
    .set('Content-Type', 'application/json')
    .send('{');
  assert.equal(response.status, 400);
  assert.equal(response.body.error.message, 'Invalid JSON request body');
});

test('central handler returns ApiError status without stack traces', async () => {
  const app = express();
  app.get('/test-error', () => { throw new ApiError(409, 'Conflict'); });
  app.use(errorHandler);
  const response = await request(app).get('/test-error');
  assert.equal(response.status, 409);
  assert.deepEqual(response.body, { error: { message: 'Conflict' } });
});
