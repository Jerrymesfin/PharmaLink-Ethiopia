import * as service from './service.js';

export async function submit(req, res) {
  const report = await service.submit(req.app.locals.pool, req.user, req.validated);
  res.status(201).json({ report });
}

export async function list(req, res) {
  res.json(await service.list(req.app.locals.pool, req.validatedQuery));
}

export async function getById(req, res) {
  res.json({ report: await service.getById(req.app.locals.pool, req.validatedParams.id) });
}

export async function update(req, res) {
  const report = await service.update(req.app.locals.pool, req.user.id, req.validatedParams.id, req.validated);
  res.json({ report });
}
