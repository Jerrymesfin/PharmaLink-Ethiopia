import * as service from './service.js';
import { sendDocument } from './documents.js';
import { ApiError } from '../../utils/ApiError.js';

export async function register(req, res) {
  const pharmacy = await service.register(req.app.locals.pool, req.user, req.validated, req.files);
  res.status(201).json({ pharmacy });
}

export async function getOwned(req, res) {
  res.json({ pharmacy: await service.getOwned(req.app.locals.pool, req.user.id) });
}

export async function updateOwned(req, res) {
  const pharmacy = await service.updateOwned(req.app.locals.pool, req.user.id, req.validated);
  res.json({ pharmacy });
}

export async function getPublicById(req, res) {
  res.json({ pharmacy: await service.getPublicById(req.app.locals.pool, req.validatedParams.id) });
}

export async function adminList(req, res) {
  res.json(await service.adminList(req.app.locals.pool, req.validatedQuery));
}

export async function getAdminById(req, res) {
  res.json({ pharmacy: await service.getAdminById(req.app.locals.pool, req.validatedParams.id) });
}

export async function verify(req, res) {
  const pharmacy = await service.verify(req.app.locals.pool, req.user.id, req.validatedParams.id, req.validated);
  res.json({ pharmacy });
}

export async function getDocument(req, res, next) {
  const document = await service.getDocument(req.app.locals.pool, req.validatedParams.documentId);
  if (req.user.role !== 'admin' && !(await service.userOwnsPharmacy(
    req.app.locals.pool, req.user.id, document.pharmacy_id,
  ))) {
    throw new ApiError(403, 'You do not have permission to access this document');
  }
  sendDocument(res, document);
}
