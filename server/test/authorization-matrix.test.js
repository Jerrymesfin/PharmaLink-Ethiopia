import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import request from 'supertest';
import { AdminReportsDatabase } from './helpers/adminReportsDatabase.js';

process.env.UPLOAD_DIR = 'tmp/matrix-verification';
const { createApp } = await import('../src/app.js');
const { documentRoot } = await import('../src/modules/pharmacies/documents.js');

const password = 'OriginalPass123';
const roles = ['anonymous', 'customer', 'owner', 'employee', 'foreignOwner', 'admin'];
let requestNumber = 400;

async function addUser(db, email, role) {
  return db.addUser({ email, role, passwordHash: bcrypt.hashSync(password, 1), fullName: 'Matrix User' });
}

async function createFixture() {
  const db = new AdminReportsDatabase();
  const app = createApp({ dbPool: db });
  const users = {
    customer: await addUser(db, 'customer@example.com', 'customer'),
    owner: await addUser(db, 'owner@example.com', 'pharmacy_owner'),
    employee: await addUser(db, 'employee@example.com', 'pharmacy_employee'),
    admin: await addUser(db, 'admin@example.com', 'admin'),
    foreignOwner: await addUser(db, 'foreign@example.com', 'pharmacy_owner'),
  };
  const pharmacyId = db.nextId++;
  const foreignPharmacyId = db.nextId++;
  const pendingPharmacyId = db.nextId++;
  db.pharmacies.set(pharmacyId, {
    id: pharmacyId, owner_user_id: users.owner.id, name: 'Own Pharmacy', address: 'Main', city: 'Addis Ababa',
    phone: '+251911111111', operating_hours: '9-9', verification_status: 'approved', rejection_reason: null,
  });
  db.pharmacies.set(foreignPharmacyId, {
    id: foreignPharmacyId, owner_user_id: users.foreignOwner.id, name: 'Foreign Pharmacy', address: 'Main', city: 'Adama',
    phone: '+251911222222', operating_hours: '9-9', verification_status: 'approved', rejection_reason: null,
  });
  db.pharmacies.set(pendingPharmacyId, {
    id: pendingPharmacyId, owner_user_id: users.foreignOwner.id, name: 'Pending Pharmacy', address: 'Main', city: 'Adama',
    phone: '+251911222222', operating_hours: '9-9', verification_status: 'pending', rejection_reason: null,
  });
  const employeeId = db.nextId++;
  db.employees.set(employeeId, {
    id: employeeId, userId: users.employee.id, pharmacyId,
    permissions: { view_listings: true, manage_listings: true }, isActive: true,
  });
  const medicines = Array.from({ length: 5 }, (_, index) => db.addMedicine({ name: `Matrix Medicine ${index + 1}` }));
  const listing = db.addListing({ pharmacyId, medicineId: medicines[0].id });
  const report = db.addReport({ reporterUserId: users.customer.id, targetType: 'medicine', targetId: medicines[0].id });
  const documentDirectory = join(documentRoot, String(pharmacyId));
  await mkdir(documentDirectory, { recursive: true });
  await writeFile(join(documentDirectory, 'license.pdf'), '%PDF-1.4 test document');
  const documentId = db.nextDocumentId++;
  db.verificationDocuments.set(documentId, {
    id: documentId, pharmacy_id: pharmacyId, file_path: `${pharmacyId}/license.pdf`, original_name: 'license.pdf', created_at: new Date(),
  });
  return { db, app, users, pharmacyId, pendingPharmacyId, employeeId, listing, report, documentId, documentDirectory };
}

const pdf = Buffer.from('%PDF-1.4 test verification document');

function endpointMatrix(fixture) {
  const { users, pharmacyId, pendingPharmacyId, employeeId, listing, report, documentId } = fixture;
  const authenticated = {};
  for (const role of roles.filter((role) => role !== 'anonymous')) authenticated[role] = 200;
  const ownerOnly = { owner: 200 };
  const adminOnly = { admin: 200 };
  const pharmacyStaff = { owner: 200, employee: 200 };
  const pharmacyPath = `/api/listings/pharmacy/${pharmacyId}`;
  return [
    { name: 'logout', method: 'post', path: '/api/auth/logout', expected: { customer: 204, owner: 204, employee: 204, foreignOwner: 204, admin: 204 } },
    { name: 'session', method: 'get', path: '/api/auth/session', expected: authenticated },
    { name: 'read own profile', method: 'get', path: '/api/users/me', expected: authenticated },
    { name: 'update own profile', method: 'patch', path: '/api/users/me', body: { fullName: 'Updated Matrix User' }, expected: authenticated },
    {
      name: 'update own credentials', method: 'put', path: '/api/users/me/credentials', expected: authenticated,
      body: (role) => role === 'anonymous' ? {} : ({ email: users[role].email, currentPassword: password, newPassword: password }),
    },
    { name: 'admin reads user', method: 'get', path: `/api/users/${users.customer.id}`, expected: adminOnly },
    { name: 'admin lists catalog', method: 'get', path: '/api/medicines/admin', expected: adminOnly },
    { name: 'admin creates medicine', method: 'post', path: '/api/medicines', body: { name: 'Matrix Catalog Entry', strength: '500 mg', dosageForm: 'Tablet' }, expected: { admin: 201 } },
    { name: 'admin reads medicine', method: 'get', path: '/api/medicines/admin/1', expected: adminOnly },
    { name: 'admin updates medicine', method: 'patch', path: '/api/medicines/1', body: { description: 'Updated by administrator' }, expected: adminOnly },
    { name: 'admin deactivates medicine', method: 'post', path: '/api/medicines/1/deactivate', expected: adminOnly },
    { name: 'owner reads pharmacy', method: 'get', path: '/api/pharmacies/mine', expected: { owner: 200, foreignOwner: 200 } },
    { name: 'owner updates pharmacy', method: 'patch', path: '/api/pharmacies/mine', body: { phone: '+251944444444' }, expected: { owner: 200, foreignOwner: 200 } },
    { name: 'admin lists pharmacies', method: 'get', path: '/api/pharmacies/admin', expected: adminOnly },
    { name: 'admin reads pharmacy', method: 'get', path: `/api/pharmacies/admin/${pharmacyId}`, expected: adminOnly },
    { name: 'admin verifies pharmacy', method: 'post', path: `/api/pharmacies/admin/${pendingPharmacyId}/verify`, body: { decision: 'approve' }, expected: adminOnly },
    { name: 'private verification document', method: 'get', path: `/api/pharmacies/${pharmacyId}/documents/${documentId}`, expected: { owner: 200, admin: 200 } },
    { name: 'staff list managed listings', method: 'get', path: `${pharmacyPath}/manage`, expected: pharmacyStaff },
    {
      name: 'staff create listing', method: 'post', path: pharmacyPath, expected: { owner: 201, employee: 201 },
      body: (role) => ({ medicineId: role === 'owner' ? 2 : 3, price: '10.00', availabilityStatus: 'in_stock', availableQuantity: 5 }),
    },
    { name: 'staff update listing price', method: 'patch', path: `${pharmacyPath}/${listing.id}/price`, body: { price: '11.00' }, expected: pharmacyStaff },
    { name: 'staff update listing availability', method: 'patch', path: `${pharmacyPath}/${listing.id}/availability`, body: { availabilityStatus: 'low_stock', availableQuantity: 2 }, expected: pharmacyStaff },
    { name: 'staff deactivate listing', method: 'post', path: `${pharmacyPath}/${listing.id}/deactivate`, expected: pharmacyStaff },
    {
      name: 'owner creates employee', method: 'post', path: `/api/pharmacies/${pharmacyId}/employees`, expected: { owner: 201 },
      body: { email: 'new-employee@example.com', password, fullName: 'New Employee', permissions: { view_listings: true } },
    },
    { name: 'owner lists employees', method: 'get', path: `/api/pharmacies/${pharmacyId}/employees`, expected: ownerOnly },
    { name: 'owner deactivates employee', method: 'post', path: `/api/pharmacies/${pharmacyId}/employees/${employeeId}/deactivate`, expected: ownerOnly },
    { name: 'admin lists reports', method: 'get', path: '/api/reports', expected: adminOnly },
    { name: 'admin reads report', method: 'get', path: `/api/reports/${report.id}`, expected: adminOnly },
    { name: 'admin updates report', method: 'patch', path: `/api/reports/${report.id}`, body: { status: 'under_review' }, expected: adminOnly },
    { name: 'admin lists accounts', method: 'get', path: '/api/admin/accounts', expected: adminOnly },
    { name: 'admin updates account', method: 'patch', path: `/api/admin/accounts/${users.customer.id}`, body: { fullName: 'Admin Updated Customer', isActive: true }, expected: adminOnly },
    { name: 'admin lists audit logs', method: 'get', path: '/api/admin/audit-logs', expected: adminOnly },
    {
      name: 'pharmacy registration', method: 'post', path: '/api/pharmacies/register', expected: { customer: 201, owner: 409, employee: 409, foreignOwner: 409, admin: 409 },
      fields: { name: 'Matrix Registered Pharmacy', address: 'Bole Road', city: 'Addis Ababa', phone: '+251933333333', operatingHours: '8-8' },
      upload: true,
    },
  ];
}

async function sendAsRole(fixture, role, endpoint) {
  const headers = { 'X-Forwarded-For': `198.51.100.${((++requestNumber - 1) % 250) + 1}` };
  let agent = request(fixture.app);
  if (role !== 'anonymous') {
    agent = request.agent(fixture.app);
    const login = await agent.post('/api/auth/login').set(headers).send({ email: fixture.users[role].email, password });
    assert.equal(login.status, 200, `${role} login failed`);
  }
  let call = agent[endpoint.method](endpoint.path).set(headers);
  if (endpoint.upload) {
    for (const [field, value] of Object.entries(endpoint.fields)) call = call.field(field, value);
    call = call.attach('documents', pdf, { filename: 'license.pdf', contentType: 'application/pdf' });
  } else if (endpoint.body !== undefined) {
    call = call.send(typeof endpoint.body === 'function' ? endpoint.body(role) : endpoint.body);
  }
  return call;
}

test('authorization matrix covers every protected endpoint across all roles and pharmacy scopes', async (t) => {
  const fixture = await createFixture();
  t.after(async () => {
    await rm(documentRoot, { recursive: true, force: true });
  });

  for (const endpoint of endpointMatrix(fixture)) {
    for (const role of roles) {
      await t.test(`${endpoint.name}: ${role}`, async () => {
        const response = await sendAsRole(fixture, role, endpoint);
        const expected = endpoint.status ?? endpoint.expected?.[role] ?? (role === 'anonymous' ? 401 : 403);
        assert.equal(response.status, expected, response.body?.error?.message ?? 'Unexpected authorization result');
      });
    }
  }
});
