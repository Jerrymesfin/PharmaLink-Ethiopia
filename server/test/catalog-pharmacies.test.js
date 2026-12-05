import test from 'node:test';
import assert from 'node:assert/strict';
import { rm } from 'node:fs/promises';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { documentRoot } from '../src/modules/pharmacies/documents.js';
import { FakeDatabase } from './helpers/fakeDatabase.js';

const password = 'OriginalPass123';
const pdf = Buffer.from('%PDF-1.4 test verification document');
let requestNumber = 100;

function setup(Database = FakeDatabase) {
  const db = new Database();
  const app = createApp({ dbPool: db });
  const api = request.agent(app);
  return {
    db,
    app,
    send: (method, path) => api[method](path).set('X-Forwarded-For', `192.0.2.${++requestNumber}`),
  };
}

async function createAccount(context, email, role = 'customer') {
  const response = await context.send('post', '/api/auth/register').send({ email, password });
  assert.equal(response.status, 201);
  if (role !== 'customer') context.db.users.get(context.db.nextId - 1).role = role;
  return response;
}

async function registerPharmacy(context, email = 'owner@example.com', city = 'Addis Ababa') {
  await createAccount(context, email);
  return context.send('post', '/api/pharmacies/register')
    .field('name', 'Test Pharmacy')
    .field('address', 'Bole Road 10')
    .field('city', city)
    .field('phone', '+251911234567')
    .field('operatingHours', '8:00 AM - 8:00 PM')
    .attach('documents', pdf, { filename: 'license.pdf', contentType: 'application/pdf' });
}

async function approvedPharmacy(context) {
  const db = context.db;
  const owner = await db.addUser({ email: `approved-${db.nextId}@example.com`, role: 'pharmacy_owner' });
  const id = db.nextId++;
  db.pharmacies.set(id, {
    id, owner_user_id: owner.id, name: 'Approved Pharmacy', address: 'Main Street', city: 'Addis Ababa',
    phone: '+251911111111', operating_hours: '9am-9pm', verification_status: 'approved',
    rejection_reason: null, created_at: new Date(), updated_at: new Date(),
  });
  return db.pharmacies.get(id);
}

test.after(async () => {
  await rm(documentRoot, { recursive: true, force: true });
});

test('anonymous medicine search supports keywords, location filtering, and empty results', async () => {
  const context = setup();
  const approved = await approvedPharmacy(context);
  const pending = await context.db.addUser({ email: 'pending@example.com', role: 'pharmacy_owner' });
  const pendingId = context.db.nextId++;
  context.db.pharmacies.set(pendingId, {
    id: pendingId, owner_user_id: pending.id, name: 'Pending Pharmacy', address: 'Other', city: 'Adama',
    phone: '+251911111111', operating_hours: '9am-9pm', verification_status: 'pending', rejection_reason: null,
  });
  const medicine = context.db.addMedicine({ name: 'Paracetamol', strength: '500 mg', dosageForm: 'Tablet' });
  const other = context.db.addMedicine({ name: 'Amoxicillin', strength: '250 mg', dosageForm: 'Suspension' });
  context.db.addListing({ pharmacyId: approved.id, medicineId: medicine.id });
  context.db.addListing({ pharmacyId: pendingId, medicineId: other.id });

  const keyword = await context.send('get', '/api/medicines/search').query({ q: 'paracet' });
  assert.equal(keyword.status, 200);
  assert.equal(keyword.body.medicines.length, 1);
  assert.equal(keyword.body.medicines[0].name, 'Paracetamol');

  const location = await context.send('get', '/api/medicines/search').query({ city: 'Addis Ababa' });
  assert.deepEqual(location.body.medicines.map((entry) => entry.id), [medicine.id]);

  const empty = await context.send('get', '/api/medicines/search').query({ q: 'no-such-medicine' });
  assert.equal(empty.status, 200);
  assert.deepEqual(empty.body.medicines, []);
  assert.equal(empty.body.pagination.total, 0);
  const beyondLastPage = await context.send('get', '/api/medicines/search').query({ page: 3, limit: 1 });
  assert.equal(beyondLastPage.body.pagination.total, 2);
  assert.deepEqual(beyondLastPage.body.medicines, []);

  const invalid = await context.send('get', '/api/medicines/search').query({ page: 0 });
  assert.equal(invalid.status, 400);
});

test('medicine details expose only active listings from approved pharmacies', async () => {
  const context = setup();
  const approved = await approvedPharmacy(context);
  const medicine = context.db.addMedicine({ name: 'Metformin', strength: '500 mg', dosageForm: 'Tablet' });
  const publicListing = context.db.addListing({ pharmacyId: approved.id, medicineId: medicine.id, price: '45.50' });
  const pendingOwner = await context.db.addUser({ email: 'pending2@example.com', role: 'pharmacy_owner' });
  const pendingId = context.db.nextId++;
  context.db.pharmacies.set(pendingId, {
    id: pendingId, owner_user_id: pendingOwner.id, name: 'Pending', address: 'Address', city: 'Addis Ababa',
    phone: '+251911111111', operating_hours: '9am-9pm', verification_status: 'pending', rejection_reason: null,
  });
  context.db.addListing({ pharmacyId: pendingId, medicineId: medicine.id, price: '1.00' });

  const response = await context.send('get', `/api/medicines/${medicine.id}`);
  assert.equal(response.status, 200);
  assert.equal(response.body.medicine.listings.length, 1);
  assert.equal(response.body.medicine.listings[0].id, publicListing.id);
  assert.equal(response.body.medicine.listings[0].price, '45.50');
  assert.ok(response.body.medicine.listings[0].availabilityUpdatedAt);
});

test('catalog management is admin-only, unique, and deactivation hides public entries', async () => {
  const context = setup();
  await createAccount(context, 'customer@example.com');
  const denied = await context.send('post', '/api/medicines').send({ name: 'Test Medicine' });
  assert.equal(denied.status, 403);

  await createAccount(context, 'admin@example.com', 'admin');
  const created = await context.send('post', '/api/medicines').send({
    name: 'Amlodipine', strength: '5 mg', dosageForm: 'Tablet', description: 'Blood pressure medicine',
  });
  assert.equal(created.status, 201);
  const id = created.body.medicine.id;
  const duplicate = await context.send('post', '/api/medicines').send({
    name: 'Amlodipine', strength: '5 mg', dosageForm: 'Tablet',
  });
  assert.equal(duplicate.status, 409);

  const updated = await context.send('patch', `/api/medicines/${id}`).send({ description: 'Updated description' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.medicine.description, 'Updated description');

  const deactivated = await context.send('post', `/api/medicines/${id}/deactivate`);
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.body.medicine.isActive, false);
  const publicDetail = await context.send('get', `/api/medicines/${id}`);
  assert.equal(publicDetail.status, 404);
  const adminDetail = await context.send('get', `/api/medicines/admin/${id}`);
  assert.equal(adminDetail.status, 200);
});

test('pharmacy registration creates pending status, stores private documents, and allows profile updates', async () => {
  const context = setup();
  const response = await registerPharmacy(context);
  assert.equal(response.status, 201);
  const pharmacy = response.body.pharmacy;
  assert.equal(pharmacy.verificationStatus, 'pending');
  assert.equal(pharmacy.documents.length, 1);
  assert.equal(pharmacy.filePath, undefined);
  assert.equal(pharmacy.documents[0].filePath, undefined);

  const own = await context.send('get', '/api/pharmacies/mine');
  assert.equal(own.status, 200);
  assert.equal(own.body.pharmacy.id, pharmacy.id);
  const updated = await context.send('patch', '/api/pharmacies/mine').send({ phone: '+251922345678' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.pharmacy.phone, '+251922345678');

  const publicDetail = await context.send('get', `/api/pharmacies/${pharmacy.id}`);
  assert.equal(publicDetail.status, 200);
  assert.equal(publicDetail.body.pharmacy.verificationStatus, 'pending');
  assert.equal(publicDetail.body.pharmacy.documents, undefined);
});

test('verification rejects without a reason and approval writes an audit record', async () => {
  const context = setup();
  const registration = await registerPharmacy(context);
  const pharmacyId = registration.body.pharmacy.id;
  await createAccount(context, 'admin@example.com', 'admin');
  const queue = await context.send('get', '/api/pharmacies/admin').query({ status: 'pending' });
  assert.equal(queue.status, 200);
  assert.equal(queue.body.pagination.total, 1);
  const review = await context.send('get', `/api/pharmacies/admin/${pharmacyId}`);
  assert.equal(review.status, 200);
  assert.equal(review.body.pharmacy.documents.length, 1);
  assert.equal(review.body.pharmacy.owner.email, 'owner@example.com');

  const rejectedWithoutReason = await context.send('post', `/api/pharmacies/admin/${pharmacyId}/verify`)
    .send({ decision: 'reject' });
  assert.equal(rejectedWithoutReason.status, 400);

  const approved = await context.send('post', `/api/pharmacies/admin/${pharmacyId}/verify`)
    .send({ decision: 'approve' });
  assert.equal(approved.status, 200);
  assert.equal(approved.body.pharmacy.verificationStatus, 'approved');
  assert.equal(context.db.auditLogs.size, 1);
  const audit = [...context.db.auditLogs.values()][0];
  assert.equal(audit.action, 'pharmacy.approved');
  assert.equal(audit.entity_id, pharmacyId);
  const repeated = await context.send('post', `/api/pharmacies/admin/${pharmacyId}/verify`)
    .send({ decision: 'reject', rejectionReason: 'Changed decision' });
  assert.equal(repeated.status, 409);
});

test('rejected pharmacies record the required reason and audit action', async () => {
  const context = setup();
  const registration = await registerPharmacy(context);
  const pharmacyId = registration.body.pharmacy.id;
  await createAccount(context, 'admin@example.com', 'admin');

  const rejected = await context.send('post', `/api/pharmacies/admin/${pharmacyId}/verify`)
    .send({ decision: 'reject', rejectionReason: 'License could not be validated' });
  assert.equal(rejected.status, 200);
  assert.equal(rejected.body.pharmacy.verificationStatus, 'rejected');
  assert.equal(rejected.body.pharmacy.rejectionReason, 'License could not be validated');
  const audit = [...context.db.auditLogs.values()][0];
  assert.equal(audit.action, 'pharmacy.rejected');
  assert.equal(audit.details.rejectionReason, 'License could not be validated');
});

test('verification failure rolls back the status change and audit record', async () => {
  class FailingAuditDatabase extends FakeDatabase {
    async query(sql, params) {
      if (sql.includes('INSERT INTO audit_logs')) throw new Error('Simulated audit failure');
      return super.query(sql, params);
    }
  }
  const context = setup(FailingAuditDatabase);
  const registration = await registerPharmacy(context);
  const pharmacyId = registration.body.pharmacy.id;
  await createAccount(context, 'admin@example.com', 'admin');

  const response = await context.send('post', `/api/pharmacies/admin/${pharmacyId}/verify`)
    .send({ decision: 'approve' });
  assert.equal(response.status, 500);
  assert.equal(context.db.pharmacies.get(pharmacyId).verification_status, 'pending');
  assert.equal(context.db.auditLogs.size, 0);
});

test('verification documents are available only to the owning pharmacy and admins', async () => {
  const context = setup();
  const registration = await registerPharmacy(context);
  const login = await context.send('post', '/api/auth/login').send({ email: 'owner@example.com', password });
  assert.equal(login.status, 200);
  const ownerCookie = login.headers['set-cookie'][0].split(';')[0];
  const pharmacyId = registration.body.pharmacy.id;
  const documentId = registration.body.pharmacy.documents[0].id;

  const anonymous = await request(context.app)
    .get(`/api/pharmacies/${pharmacyId}/documents/${documentId}`);
  assert.equal(anonymous.status, 401);

  await createAccount(context, 'other@example.com');
  const forbidden = await context.send('get', `/api/pharmacies/${pharmacyId}/documents/${documentId}`);
  assert.equal(forbidden.status, 403);

  const owner = await request(context.app)
    .get(`/api/pharmacies/${pharmacyId}/documents/${documentId}`)
    .set('Cookie', ownerCookie);
  assert.equal(owner.status, 200, JSON.stringify(owner.body));
  assert.match(owner.headers['content-type'], /application\/pdf/);
  assert.ok(owner.body.length > 0);

  await createAccount(context, 'admin@example.com', 'admin');
  const admin = await context.send('get', `/api/pharmacies/${pharmacyId}/documents/${documentId}`);
  assert.equal(admin.status, 200);
});

test('pharmacy registration rejects missing documents, invalid types, and oversized files', async () => {
  const context = setup();
  await createAccount(context, 'owner@example.com');
  const fields = {
    name: 'Test Pharmacy', address: 'Bole Road', city: 'Addis Ababa',
    phone: '+251911234567', operatingHours: '8am-8pm',
  };
  const missing = await context.send('post', '/api/pharmacies/register').field(fields);
  assert.equal(missing.status, 400);

  const invalidType = await context.send('post', '/api/pharmacies/register').field(fields)
    .attach('documents', Buffer.from('not allowed'), { filename: 'license.exe', contentType: 'application/octet-stream' });
  assert.equal(invalidType.status, 415);

  const oversized = await context.send('post', '/api/pharmacies/register').field(fields)
    .attach('documents', Buffer.alloc(5 * 1024 * 1024 + 1), { filename: 'license.pdf', contentType: 'application/pdf' });
  assert.equal(oversized.status, 413);
});

test('non-admins cannot review pharmacies and invalid identifiers return 404', async () => {
  const context = setup();
  await createAccount(context, 'customer@example.com');
  const denied = await context.send('get', '/api/pharmacies/admin');
  assert.equal(denied.status, 403);
  const review = await context.send('post', '/api/pharmacies/admin/1/verify').send({ decision: 'approve' });
  assert.equal(review.status, 403);
  const missing = await context.send('get', '/api/pharmacies/999');
  assert.equal(missing.status, 404);
  const invalid = await context.send('get', '/api/medicines/not-a-number');
  assert.equal(invalid.status, 400);
});
