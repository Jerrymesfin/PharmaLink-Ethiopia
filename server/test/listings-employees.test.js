import test from 'node:test';
import assert from 'node:assert/strict';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { createApp } from '../src/app.js';
import { ListingsEmployeesDatabase } from './helpers/listingsEmployeesDatabase.js';

const password = 'OriginalPass123';
let requestNumber = 200;

function setup() {
  const db = new ListingsEmployeesDatabase();
  const app = createApp({ dbPool: db });
  const api = request.agent(app);
  return {
    db,
    send: (method, path) => api[method](path).set('X-Forwarded-For', `198.51.100.${++requestNumber}`),
  };
}

async function addPharmacy(db, name, status = 'approved') {
  const owner = await db.addUser({ email: `${name.replaceAll(' ', '-').toLowerCase()}@example.com`, role: 'pharmacy_owner', passwordHash: bcrypt.hashSync(password, 4) });
  const id = db.nextId++;
  db.pharmacies.set(id, {
    id, owner_user_id: owner.id, name, address: 'Main Street', city: 'Addis Ababa',
    phone: '+251911111111', operating_hours: '9am-9pm', verification_status: status,
    rejection_reason: null, created_at: new Date(), updated_at: new Date(),
  });
  return { owner, pharmacy: db.pharmacies.get(id) };
}

async function loginOwner(context, pharmacy) {
  const agent = request.agent(createApp({ dbPool: context.db }));
  const response = await agent.post('/api/auth/login').set('X-Forwarded-For', `203.0.113.${++requestNumber}`)
    .send({ email: `${pharmacy.name.replaceAll(' ', '-').toLowerCase()}@example.com`, password });
  assert.equal(response.status, 200);
  return agent;
}

async function registerCustomer(context, email) {
  const response = await context.send('post', '/api/auth/register').send({ email, password });
  assert.equal(response.status, 201);
  return response;
}

test('owners manage listing lifecycle with validation and availability timestamps', async () => {
  const context = setup();
  const { pharmacy } = await addPharmacy(context.db, 'Lifecycle Pharmacy');
  const medicine = context.db.addMedicine({ name: 'Amoxicillin', strength: '250 mg', dosageForm: 'Capsule' });
  const otherMedicine = context.db.addMedicine({ name: 'Amoxicillin', strength: '500 mg', dosageForm: 'Capsule' });
  const inactive = context.db.addMedicine({ name: 'Old Medicine', isActive: false });
  const agent = await loginOwner(context, pharmacy);

  const invalid = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: medicine.id, price: '-1', availabilityStatus: 'unknown' });
  assert.equal(invalid.status, 400);
  const missing = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: 99999, price: '10.00', availabilityStatus: 'in_stock' });
  assert.equal(missing.status, 400);
  const inactiveResult = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: inactive.id, price: '10.00', availabilityStatus: 'in_stock' });
  assert.equal(inactiveResult.status, 400);
  const pendingOwner = await addPharmacy(context.db, 'Pending Pharmacy', 'pending');
  const pendingAgent = await loginOwner(context, pendingOwner.pharmacy);
  const pendingListing = await pendingAgent.post(`/api/listings/pharmacy/${pendingOwner.pharmacy.id}`)
    .send({ medicineId: otherMedicine.id, price: '10.00', availabilityStatus: 'in_stock' });
  assert.equal(pendingListing.status, 403);

  const created = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: medicine.id, price: '12.50', availabilityStatus: 'low_stock', availableQuantity: 4 });
  assert.equal(created.status, 201);
  assert.equal(created.body.listing.price, '12.50');
  assert.equal(created.body.listing.medicine.name, 'Amoxicillin');
  const listingId = created.body.listing.id;
  const originalTimestamp = new Date(created.body.listing.availabilityUpdatedAt).getTime();
  assert.ok(originalTimestamp);

  const duplicate = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: medicine.id, price: '13.00', availabilityStatus: 'in_stock' });
  assert.equal(duplicate.status, 409);

  const priced = await agent.patch(`/api/listings/pharmacy/${pharmacy.id}/${listingId}/price`).send({ price: '14.75' });
  assert.equal(priced.status, 200);
  assert.equal(priced.body.listing.price, '14.75');
  assert.equal(new Date(priced.body.listing.availabilityUpdatedAt).getTime(), originalTimestamp);

  const updated = await agent.patch(`/api/listings/pharmacy/${pharmacy.id}/${listingId}/availability`)
    .send({ availabilityStatus: 'out_of_stock', availableQuantity: 0 });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.listing.availableQuantity, 0);
  assert.ok(new Date(updated.body.listing.availabilityUpdatedAt).getTime() > originalTimestamp);

  const { pharmacy: foreignPharmacy } = await addPharmacy(context.db, 'Foreign Pharmacy');
  const foreignAgent = await loginOwner(context, foreignPharmacy);
  const crossPharmacy = await foreignAgent.patch(`/api/listings/pharmacy/${foreignPharmacy.id}/${listingId}/price`)
    .send({ price: '1.00' });
  assert.equal(crossPharmacy.status, 404);
  const crossCreate = await foreignAgent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: otherMedicine.id, price: '10.00', availabilityStatus: 'in_stock' });
  assert.equal(crossCreate.status, 403);

  const deactivated = await agent.post(`/api/listings/pharmacy/${pharmacy.id}/${listingId}/deactivate`);
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.body.listing.isActive, false);
  const publicResult = await context.send('get', `/api/listings/medicine/${medicine.id}`);
  assert.deepEqual(publicResult.body.listings, []);
  const managed = await agent.get(`/api/listings/pharmacy/${pharmacy.id}/manage`);
  assert.equal(managed.body.listings.length, 1);
  assert.equal(managed.body.listings[0].isActive, false);
});

test('public listing queries include prices and timestamps only for approved active entries', async () => {
  const context = setup();
  const approved = await addPharmacy(context.db, 'Public Pharmacy');
  const pending = await addPharmacy(context.db, 'Pending Public Pharmacy', 'pending');
  const medicine = context.db.addMedicine({ name: 'Paracetamol', strength: '500 mg', dosageForm: 'Tablet' });
  const inactiveMedicine = context.db.addMedicine({ name: 'Hidden Medicine', isActive: false });
  const visible = context.db.addListing({ pharmacyId: approved.pharmacy.id, medicineId: medicine.id, price: '22.00' });
  context.db.addListing({ pharmacyId: pending.pharmacy.id, medicineId: medicine.id, price: '1.00' });
  context.db.addListing({ pharmacyId: approved.pharmacy.id, medicineId: medicine.id, price: '2.00', isActive: false });
  context.db.addListing({ pharmacyId: approved.pharmacy.id, medicineId: inactiveMedicine.id });

  const byMedicine = await context.send('get', `/api/listings/medicine/${medicine.id}`);
  assert.equal(byMedicine.status, 200);
  assert.deepEqual(byMedicine.body.listings.map((listing) => listing.id), [visible.id]);
  assert.equal(byMedicine.body.listings[0].price, '22.00');
  assert.ok(byMedicine.body.listings[0].availabilityUpdatedAt);
  assert.equal(byMedicine.body.listings[0].pharmacy.verificationStatus, 'approved');

  const byPharmacy = await context.send('get', `/api/listings/pharmacy/${approved.pharmacy.id}`);
  assert.equal(byPharmacy.status, 200);
  assert.deepEqual(byPharmacy.body.listings.map((listing) => listing.id), [visible.id]);
  assert.equal(byPharmacy.body.pagination.total, 1);
  const beyondLastPage = await context.send('get', `/api/listings/pharmacy/${approved.pharmacy.id}`).query({ page: 2, limit: 1 });
  assert.equal(beyondLastPage.body.pagination.total, 1);
  assert.deepEqual(beyondLastPage.body.listings, []);
  assert.equal((await context.send('get', `/api/listings/pharmacy/${pending.pharmacy.id}`)).status, 404);
  assert.equal((await context.send('get', '/api/listings/medicine/99999')).body.listings.length, 0);
});

test('only pharmacy owners create and manage employees', async () => {
  const context = setup();
  const { pharmacy } = await addPharmacy(context.db, 'Employee Pharmacy');
  const foreign = await addPharmacy(context.db, 'Other Employee Pharmacy');
  const agent = await loginOwner(context, pharmacy);
  const foreignAgent = await loginOwner(context, foreign.pharmacy);
  await registerCustomer(context, 'customer@example.com');

  const customerAgent = request.agent(createApp({ dbPool: context.db }));
  await customerAgent.post('/api/auth/login').set('X-Forwarded-For', `203.0.113.${++requestNumber}`)
    .send({ email: 'customer@example.com', password });
  const denied = await customerAgent.post(`/api/pharmacies/${pharmacy.id}/employees`)
    .send({ email: 'employee@example.com', password, fullName: 'Employee' });
  assert.equal(denied.status, 403);
  const foreignDenied = await foreignAgent.get(`/api/pharmacies/${pharmacy.id}/employees`);
  assert.equal(foreignDenied.status, 403);

  const created = await agent.post(`/api/pharmacies/${pharmacy.id}/employees`).send({
    email: 'employee@example.com', password, fullName: 'Test Employee', phone: '+251922222222',
    permissions: { view_listings: true, manage_listings: false },
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.employee.permissions.view_listings, true);
  assert.equal(created.body.employee.permissions.manage_listings, false);
  assert.equal(created.body.employee.passwordHash, undefined);
  const list = await agent.get(`/api/pharmacies/${pharmacy.id}/employees`);
  assert.equal(list.body.employees.length, 1);

  const duplicate = await agent.post(`/api/pharmacies/${pharmacy.id}/employees`)
    .send({ email: 'employee@example.com', password, fullName: 'Duplicate Employee' });
  assert.equal(duplicate.status, 409);
  assert.equal([...context.db.users.values()].filter((user) => user.email === 'employee@example.com').length, 1);

  const employeeAgent = request.agent(createApp({ dbPool: context.db }));
  const login = await employeeAgent.post('/api/auth/login').set('X-Forwarded-For', `203.0.113.${++requestNumber}`)
    .send({ email: 'employee@example.com', password });
  assert.equal(login.status, 200);
  const medicine = context.db.addMedicine({ name: 'Employee Medicine' });
  const employeeDenied = await employeeAgent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: medicine.id, price: '5.00', availabilityStatus: 'in_stock' });
  assert.equal(employeeDenied.status, 403);
  assert.equal((await employeeAgent.get(`/api/listings/pharmacy/${pharmacy.id}/manage`)).status, 200);
  assert.equal((await employeeAgent.get(`/api/pharmacies/${pharmacy.id}/employees`)).status, 403);

  const deactivated = await agent.post(`/api/pharmacies/${pharmacy.id}/employees/${created.body.employee.id}/deactivate`);
  assert.equal(deactivated.status, 200);
  assert.equal(deactivated.body.employee.isActive, false);
  assert.equal((await employeeAgent.get(`/api/listings/pharmacy/${pharmacy.id}/manage`)).status, 401);
  assert.equal((await employeeAgent.get('/api/auth/session')).status, 401);
  const deactivatedAgain = await agent.post(`/api/pharmacies/${pharmacy.id}/employees/${created.body.employee.id}/deactivate`);
  assert.equal(deactivatedAgain.status, 200);
});

test('employees with management permission can update listings but not employees', async () => {
  const context = setup();
  const { pharmacy } = await addPharmacy(context.db, 'Manager Pharmacy');
  const agent = await loginOwner(context, pharmacy);
  const created = await agent.post(`/api/pharmacies/${pharmacy.id}/employees`).send({
    email: 'manager@example.com', password, fullName: 'Manager', permissions: { manage_listings: true },
  });
  assert.equal(created.status, 201);
  const medicine = context.db.addMedicine({ name: 'Managed Medicine' });
  const listing = await agent.post(`/api/listings/pharmacy/${pharmacy.id}`)
    .send({ medicineId: medicine.id, price: '8.00', availabilityStatus: 'in_stock' });
  const employeeAgent = request.agent(createApp({ dbPool: context.db }));
  await employeeAgent.post('/api/auth/login').set('X-Forwarded-For', `203.0.113.${++requestNumber}`)
    .send({ email: 'manager@example.com', password });
  const updated = await employeeAgent.patch(`/api/listings/pharmacy/${pharmacy.id}/${listing.body.listing.id}/price`)
    .send({ price: '9.00' });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.listing.price, '9.00');
  assert.equal((await employeeAgent.get(`/api/pharmacies/${pharmacy.id}/employees`)).status, 403);
});
