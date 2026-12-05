import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import cookieParser from 'cookie-parser';
import express from 'express';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { authenticate, authorizePharmacy } from '../src/middleware/auth.js';
import { FakeDatabase } from './helpers/fakeDatabase.js';

const password = 'OriginalPass123';
let requestNumber = 0;

function setup() {
  const db = new FakeDatabase();
  const app = createApp({ dbPool: db });
  const api = request.agent(app);
  return {
    db,
    app,
    api,
    send: (method, path) => api[method](path).set('X-Forwarded-For', `192.0.2.${++requestNumber}`),
  };
}

function sessionCookie(response) {
  return response.headers['set-cookie'][0].split(';')[0];
}

async function registered(context, email = 'customer@example.com') {
  const response = await context.send('post', '/api/auth/register').send({
    email, password, fullName: 'Test Customer', phone: '+251911234567',
  });
  assert.equal(response.status, 201);
  return { response, cookie: sessionCookie(response) };
}

test('register, session, login, and logout use an HTTP-only session cookie', async () => {
  const context = setup();
  const { response, cookie } = await registered(context);
  assert.equal(response.body.user.email, 'customer@example.com');
  assert.equal(response.body.user.role, 'customer');
  assert.equal(response.body.user.passwordHash, undefined);
  assert.match(response.headers['set-cookie'][0], /HttpOnly/);
  assert.match(response.headers['set-cookie'][0], /SameSite=Strict/);
  assert.match(response.headers['set-cookie'][0], /Path=\/api/);

  const session = await context.send('get', '/api/auth/session');
  assert.equal(session.status, 200);
  assert.equal(session.body.user.email, 'customer@example.com');

  const logout = await context.send('post', '/api/auth/logout');
  assert.equal(logout.status, 204);
  assert.match(logout.headers['set-cookie'][0], /pharmalink_session=;/);

  const replay = await request(context.app).get('/api/auth/session').set('Cookie', cookie);
  assert.equal(replay.status, 401);

  const login = await context.send('post', '/api/auth/login').send({
    email: 'customer@example.com', password,
  });
  assert.equal(login.status, 200);
});

test('wrong credentials and unknown emails return the same generic 401', async () => {
  const context = setup();
  await registered(context);
  const wrongPassword = await context.send('post', '/api/auth/login').send({
    email: 'customer@example.com', password: 'WrongPassword123',
  });
  const unknownEmail = await context.send('post', '/api/auth/login').send({
    email: 'unknown@example.com', password: 'WrongPassword123',
  });
  assert.equal(wrongPassword.status, 401);
  assert.equal(unknownEmail.status, 401);
  assert.deepEqual(wrongPassword.body, unknownEmail.body);
  assert.deepEqual(wrongPassword.body, { error: { message: 'Invalid email or password' } });
});

test('duplicate registration and invalid registration data are rejected', async () => {
  const context = setup();
  await registered(context);
  const duplicate = await context.send('post', '/api/auth/register').send({
    email: 'CUSTOMER@example.com', password,
  });
  assert.equal(duplicate.status, 409);

  const invalid = await context.send('post', '/api/auth/register').send({
    email: 'not-an-email', password: 'short', role: 'admin',
  });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.body.error.message, 'Validation failed');
  assert.ok(invalid.body.error.details.length > 0);
});

test('protected endpoints reject missing, malformed, and inactive-user sessions', async () => {
  const context = setup();
  const missing = await context.send('get', '/api/users/me');
  assert.equal(missing.status, 401);

  const malformed = await request(context.app).get('/api/users/me')
    .set('Cookie', 'pharmalink_session=invalid-token');
  assert.equal(malformed.status, 401);

  const user = await context.db.addUser({ email: 'inactive@example.com', isActive: false });
  const { createSessionToken } = await import('../src/utils/session.js');
  const inactive = await request(context.app).get('/api/users/me')
    .set('Cookie', `pharmalink_session=${createSessionToken(user)}`);
  assert.equal(inactive.status, 401);
});

test('authentication endpoints are rate limited', async () => {
  const context = setup();
  let response;
  for (let attempt = 0; attempt < 10; attempt += 1) {
    response = await request(context.app).post('/api/auth/login')
      .set('X-Forwarded-For', '192.0.2.250')
      .send({ email: 'missing@example.com', password: 'WrongPassword123' });
  }
  assert.equal(response.status, 401);
  response = await request(context.app).post('/api/auth/login')
    .set('X-Forwarded-For', '192.0.2.250')
    .send({ email: 'missing@example.com', password: 'WrongPassword123' });
  assert.equal(response.status, 429);
});

test('customers can read and update their own profile', async () => {
  const context = setup();
  await registered(context);
  const me = await context.send('get', '/api/users/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.user.fullName, 'Test Customer');

  const update = await context.send('patch', '/api/users/me').send({
    fullName: 'Updated Customer', phone: '+251922345678',
  });
  assert.equal(update.status, 200);
  assert.equal(update.body.user.fullName, 'Updated Customer');

  const unchanged = await context.send('patch', '/api/users/me').send({
    fullName: 'Updated Customer',
  });
  assert.equal(unchanged.status, 200);

  const invalid = await context.send('patch', '/api/users/me').send({ phone: 'abc' });
  assert.equal(invalid.status, 400);
  const empty = await context.send('patch', '/api/users/me').send({});
  assert.equal(empty.status, 400);
});

test('credential updates require the current password and rotate the session', async () => {
  const context = setup();
  const { cookie } = await registered(context);

  const wrongCurrent = await context.send('put', '/api/users/me/credentials').send({
    currentPassword: 'WrongPassword123', newPassword: 'NewPassword123',
  });
  assert.equal(wrongCurrent.status, 401);

  const updated = await context.send('put', '/api/users/me/credentials').send({
    email: 'updated@example.com', currentPassword: password, newPassword: 'NewPassword123',
  });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.user.email, 'updated@example.com');

  const oldSession = await request(context.app).get('/api/auth/session').set('Cookie', cookie);
  assert.equal(oldSession.status, 401);
  const newSession = await context.send('get', '/api/auth/session');
  assert.equal(newSession.status, 200);

  const oldPassword = await context.send('post', '/api/auth/login').send({
    email: 'updated@example.com', password,
  });
  assert.equal(oldPassword.status, 401);
  const newPassword = await context.send('post', '/api/auth/login').send({
    email: 'updated@example.com', password: 'NewPassword123',
  });
  assert.equal(newPassword.status, 200);
});

test('customers cannot read another user account', async () => {
  const context = setup();
  await registered(context);
  await context.db.addUser({ email: 'other@example.com' });
  const response = await context.send('get', `/api/users/${context.db.nextId - 1}`);
  assert.equal(response.status, 403);
});

test('pharmacy authorization enforces ownership, active employment, and permissions', async () => {
  const context = setup();
  const { cookie: ownerCookie } = await registered(context, 'owner@example.com');
  const ownerId = context.db.nextId - 1;
  context.db.users.get(ownerId).role = 'pharmacy_owner';
  context.db.pharmacies.set(1, { id: 1, ownerUserId: ownerId });

  const employee = await context.db.addUser({
    email: 'employee@example.com', role: 'pharmacy_employee',
    passwordHash: await bcrypt.hash(password, 12),
  });
  context.db.employees.set(1, { userId: employee.id, pharmacyId: 1, isActive: true, permissions: { listings: true } });
  const { createSessionToken } = await import('../src/utils/session.js');

  const app = express();
  app.locals.pool = context.db;
  app.use(cookieParser());
  app.use(express.json());
  app.get('/pharmacies/:pharmacyId', authenticate, authorizePharmacy({ permissions: ['listings'] }), (req, res) => {
    res.json({ pharmacyId: req.pharmacyId });
  });
  app.use((error, req, res, next) => res.status(error.status ?? 500).json({ error: { message: error.message } }));

  const own = await request(app).get('/pharmacies/1').set('Cookie', ownerCookie);
  assert.equal(own.status, 200);
  const foreign = await request(app).get('/pharmacies/2').set('Cookie', ownerCookie);
  assert.equal(foreign.status, 403);
  const permitted = await request(app).get('/pharmacies/1')
    .set('Cookie', `pharmalink_session=${createSessionToken(employee)}`);
  assert.equal(permitted.status, 200);

  context.db.employees.get(1).permissions = { listings: false };
  const denied = await request(app).get('/pharmacies/1')
    .set('Cookie', `pharmalink_session=${createSessionToken(employee)}`);
  assert.equal(denied.status, 403);
  context.db.employees.get(1).isActive = false;
  context.db.employees.get(1).permissions = { listings: true };
  const inactive = await request(app).get('/pharmacies/1')
    .set('Cookie', `pharmalink_session=${createSessionToken(employee)}`);
  assert.equal(inactive.status, 403);
});
