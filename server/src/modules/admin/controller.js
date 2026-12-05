import * as service from './service.js';

export async function listAccounts(req, res) {
  res.json(await service.listAccounts(req.app.locals.pool, req.validatedQuery));
}

export async function updateAccount(req, res) {
  const account = await service.updateAccount(req.app.locals.pool, req.user.id, req.validatedParams.userId, req.validated);
  res.json({ account });
}

export async function listAuditLogs(req, res) {
  res.json(await service.listAuditLogs(req.app.locals.pool, req.validatedQuery));
}
