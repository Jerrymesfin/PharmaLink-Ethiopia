import * as service from './service.js';

export async function listPublicByMedicine(req, res) {
  const listings = await service.listPublicByMedicine(req.app.locals.pool, req.validatedParams.medicineId);
  res.json({ listings });
}

export async function listPublicByPharmacy(req, res) {
  res.json(await service.listPublicByPharmacy(req.app.locals.pool, req.validatedParams.pharmacyId, req.validatedQuery));
}

export async function listManaged(req, res) {
  const listings = await service.listManaged(req.app.locals.pool, req.pharmacyId);
  res.json({ listings });
}

export async function create(req, res) {
  const listing = await service.create(req.app.locals.pool, req.pharmacyId, req.validated);
  res.status(201).json({ listing });
}

export async function updatePrice(req, res) {
  const listing = await service.updatePrice(req.app.locals.pool, req.pharmacyId, req.validatedParams.listingId, req.validated);
  res.json({ listing });
}

export async function updateAvailability(req, res) {
  const listing = await service.updateAvailability(req.app.locals.pool, req.pharmacyId, req.validatedParams.listingId, req.validated);
  res.json({ listing });
}

export async function deactivate(req, res) {
  const listing = await service.deactivate(req.app.locals.pool, req.pharmacyId, req.validatedParams.listingId);
  res.json({ listing });
}
