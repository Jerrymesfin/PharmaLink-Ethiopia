import * as service from './service.js';

export async function search(req, res) {
  res.json(await service.search(req.app.locals.pool, req.validatedQuery));
}

export async function getPublicById(req, res) {
  res.json({ medicine: await service.getPublicById(req.app.locals.pool, req.validatedParams.id) });
}

export async function adminSearch(req, res) {
  res.json(await service.adminSearch(req.app.locals.pool, req.validatedQuery));
}

export async function getAdminById(req, res) {
  res.json({ medicine: await service.getAdminById(req.app.locals.pool, req.validatedParams.id) });
}

export async function create(req, res) {
  const medicine = await service.create(req.app.locals.pool, req.validated);
  res.status(201).json({ medicine });
}

export async function update(req, res) {
  const medicine = await service.update(req.app.locals.pool, req.validatedParams.id, req.validated);
  res.json({ medicine });
}

export async function deactivate(req, res) {
  const medicine = await service.deactivate(req.app.locals.pool, req.validatedParams.id);
  res.json({ medicine });
}
