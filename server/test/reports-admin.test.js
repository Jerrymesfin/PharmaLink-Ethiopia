import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { AdminReportsDatabase } from './helpers/adminReportsDatabase.js';

const password = 'OriginalPass123';
let requestNumber = 300;

function setup() {
  const db = new AdminReportsDatabase();
  const app = createApp({ dbPool: db });
  return {
    db,
    send: (method, path) => request(app)[method](path).set('X-Forwarded-For', `192.0.2.${((++requestNumber - 1) % 250) + 1}`),
  };
}

async function addUser(db, email, role = 'customer') {
  return db.addUser({ email, role, passwordHash: bcrypt.hashSync(password, 4), fullName: 'Test User' });
}

async function login(context, email) {
  const agent = request.agent(createApp({ dbPool: context.db }));
  const response = await agent.post('/api/auth/login').set('X-Forwarded-For', `192.0.2.${((++requestNumber - 1) % 250) + 1}`)
    .send({ email, password });
  assert.equal(response.status, 200);
  return agent;
}

test('anonymous and authenticated users can submit valid reports', async () => {
  const context = setup();
  const medicine = context.db.addMedicine({ name: 'Reported Medicine' });
  const anonymous = await context.send('post', '/api/reports').send({
    description: 'The strength shown for this medicine is incorrect', targetType: 'medicine', targetId: medicine.id,
  });
  assert.equal(anonymous.status, 201);
  assert.equal(anonymous.body.report.reporterUserId, null);
  assert.equal(anonymous.body.report.reporter, null);
  assert.equal(anonymous.body.report.status, 'open');

  await addUser(context.db, 'reporter@example.com');
  const agent = await login(context, 'reporter@example.com');
  const authenticated = await agent.post('/api/reports').send({
    description: 'This pharmacy appears to have incorrect contact information', targetType: 'other',
  });
  assert.equal(authenticated.status, 201);
  assert.equal(authenticated.body.report.reporterUserId, [...context.db.users.values()][0].id);
  assert.equal(authenticated.body.report.targetId, null);

  const missingTarget = await context.send('post', '/api/reports').send({ description: 'Missing target details', targetType: 'medicine' });
  assert.equal(missingTarget.status, 400);
  const nonexistentTarget = await context.send('post', '/api/reports').send({
    description: 'This listing does not exist', targetType: 'listing', targetId: 99999,
  });
  assert.equal(nonexistentTarget.status, 404);
  const generalWithTarget = await context.send('post', '/api/reports').send({
    description: 'General feedback about the platform', targetType: 'other', targetId: medicine.id,
  });
  assert.equal(generalWithTarget.status, 400);
});

test('admins list, filter, inspect, and resolve reports with audit records', async () => {
  const context = setup();
  await addUser(context.db, 'admin@example.com', 'admin');
  await addUser(context.db, 'reporter@example.com');
  const first = context.db.addReport({ reporterUserId: 2, targetType: 'medicine', targetId: 1 });
  const second = context.db.addReport({ reporterUserId: null, targetType: 'pharmacy', targetId: 1, status: 'dismissed' });
  const agent = await login(context, 'admin@example.com');

  const all = await agent.get('/api/reports');
  assert.equal(all.status, 200);
  assert.equal(all.body.pagination.total, 2);
  assert.equal(all.body.reports.find((report) => report.id === first.id).reporter.email, 'reporter@example.com');
  const filtered = await agent.get('/api/reports').query({ status: 'dismissed', targetType: 'pharmacy' });
  assert.deepEqual(filtered.body.reports.map((report) => report.id), [second.id]);
  const beyondLastPage = await agent.get('/api/reports').query({ page: 3, limit: 1 });
  assert.equal(beyondLastPage.body.pagination.total, 2);
  assert.deepEqual(beyondLastPage.body.reports, []);
  assert.equal((await agent.get('/api/reports/99999')).status, 404);

  const reviewing = await agent.patch(`/api/reports/${first.id}`).send({ status: 'under_review' });
  assert.equal(reviewing.status, 200);
  assert.equal(reviewing.body.report.status, 'under_review');
  const resolved = await agent.patch(`/api/reports/${first.id}`)
    .send({ status: 'resolved', actionTaken: 'Corrected the medicine information' });
  assert.equal(resolved.status, 200);
  assert.equal(resolved.body.report.actionTaken, 'Corrected the medicine information');
  assert.equal((await agent.patch(`/api/reports/${first.id}`).send({ status: 'under_review' })).status, 409);
  assert.equal((await agent.patch(`/api/reports/${second.id}`).send({ status: 'resolved' })).status, 409);

  const audits = [...context.db.auditLogs.values()].filter((log) => log.entity_type === 'report');
  assert.equal(audits.length, 2);
  assert.equal(audits.find((log) => log.action === 'report.resolved').entity_id, first.id);
});

test('report status and audit writes roll back together on failure', async () => {
  const context = setup();
  await addUser(context.db, 'admin@example.com', 'admin');
  const report = context.db.addReport();
  const agent = await login(context, 'admin@example.com');
  const query = context.db.query.bind(context.db);
  context.db.query = async (sql, params) => {
    if (sql.startsWith('INSERT INTO audit_logs')) throw new Error('Simulated audit failure');
    return query(sql, params);
  };
  const response = await agent.patch(`/api/reports/${report.id}`).send({ status: 'under_review' });
  assert.equal(response.status, 500);
  assert.equal(context.db.reports.get(report.id).status, 'open');
  assert.equal(context.db.auditLogs.size, 0);
});

test('admins can list and update accounts while protecting sessions and admin accounts', async () => {
  const context = setup();
  const admin = await addUser(context.db, 'admin@example.com', 'admin');
  const otherAdmin = await addUser(context.db, 'other-admin@example.com', 'admin');
  const customer = await addUser(context.db, 'customer@example.com');
  const owner = await addUser(context.db, 'owner@example.com', 'pharmacy_owner');
  context.db.pharmacies.set(1, {
    id: 1, owner_user_id: owner.id, name: 'Managed Pharmacy', address: 'Main', city: 'Addis Ababa',
    phone: '+251911111111', operating_hours: '9-9', verification_status: 'approved', rejection_reason: null,
  });
  const adminAgent = await login(context, 'admin@example.com');
  const customerAgent = await login(context, 'customer@example.com');

  const filtered = await adminAgent.get('/api/admin/accounts').query({ role: 'pharmacy_owner', isActive: 'true', q: 'owner@' });
  assert.equal(filtered.status, 200);
  assert.equal(filtered.body.pagination.total, 1);
  assert.equal(filtered.body.accounts[0].pharmacy.name, 'Managed Pharmacy');
  assert.equal(filtered.body.accounts[0].isActive, true);
  const updated = await adminAgent.patch(`/api/admin/accounts/${customer.id}`).send({ fullName: 'Updated Customer', isActive: false });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.account.fullName, 'Updated Customer');
  assert.equal(updated.body.account.isActive, false);
  assert.equal(updated.body.account.passwordHash, undefined);
  assert.equal((await customerAgent.get('/api/auth/session')).status, 401);
  assert.equal(context.db.users.get(customer.id).token_version, 1);
  assert.equal((await adminAgent.patch(`/api/admin/accounts/${otherAdmin.id}`).send({ isActive: false })).status, 403);
  assert.equal((await adminAgent.patch(`/api/admin/accounts/${admin.id}`).send({ isActive: false })).status, 403);
  assert.equal((await adminAgent.patch('/api/admin/accounts/99999').send({ isActive: false })).status, 404);

  const audit = [...context.db.auditLogs.values()].find((log) => log.action === 'account.updated');
  assert.equal(audit.entity_id, customer.id);
  assert.equal(audit.details.current.isActive, false);
});

test('account updates and audit writes roll back together on failure', async () => {
  const context = setup();
  await addUser(context.db, 'admin@example.com', 'admin');
  const customer = await addUser(context.db, 'customer@example.com');
  const agent = await login(context, 'admin@example.com');
  const query = context.db.query.bind(context.db);
  context.db.query = async (sql, params) => {
    if (sql.startsWith('INSERT INTO audit_logs')) throw new Error('Simulated audit failure');
    return query(sql, params);
  };
  const response = await agent.patch(`/api/admin/accounts/${customer.id}`).send({ isActive: false });
  assert.equal(response.status, 500);
  assert.equal(context.db.users.get(customer.id).is_active, true);
  assert.equal(context.db.users.get(customer.id).token_version, 0);
  assert.equal(context.db.auditLogs.size, 0);
});

test('audit logs are paginated, filterable, and never expose sensitive fields', async () => {
  const context = setup();
  await addUser(context.db, 'admin@example.com', 'admin');
  await addUser(context.db, 'customer@example.com');
  context.db.auditLogs.set(1, {
    id: 1, admin_user_id: 1, action: 'account.updated', entity_type: 'user', entity_id: 2,
    details: { previous: { isActive: true } }, created_at: new Date(),
  });
  const agent = await login(context, 'admin@example.com');
  const response = await agent.get('/api/admin/audit-logs').query({ entityType: 'user', entityId: 2 });
  assert.equal(response.status, 200);
  assert.equal(response.body.auditLogs.length, 1);
  assert.equal(response.body.auditLogs[0].adminEmail, 'admin@example.com');
  assert.deepEqual(response.body.auditLogs[0].details, { previous: { isActive: true } });
  assert.equal(response.body.auditLogs[0].passwordHash, undefined);
  const empty = await agent.get('/api/admin/audit-logs').query({ action: 'unknown' });
  assert.equal(empty.body.pagination.total, 0);
  assert.deepEqual(empty.body.auditLogs, []);
});
