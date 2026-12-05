import * as service from './service.js';

export async function create(req, res) {
  const employee = await service.create(req.app.locals.pool, req.user.id, req.pharmacyId, req.validated);
  res.status(201).json({ employee });
}

export async function list(req, res) {
  const employees = await service.list(req.app.locals.pool, req.pharmacyId);
  res.json({ employees });
}

export async function deactivate(req, res) {
  const employee = await service.deactivate(req.app.locals.pool, req.pharmacyId, req.validatedParams.employeeId);
  res.json({ employee });
}
