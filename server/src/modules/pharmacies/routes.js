import { Router } from 'express';
import { z } from 'zod';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import { requireVerificationDocuments } from './documents.js';
import {
  adminPharmacyQuerySchema, pharmacyIdSchema, registerPharmacySchema,
  updatePharmacySchema, verificationSchema,
} from './validation.js';

export const pharmaciesRouter = Router();
const documentParamsSchema = z.object({
  id: z.coerce.number().int().positive(),
  documentId: z.coerce.number().int().positive(),
});

pharmaciesRouter.post('/register', authenticate, ...requireVerificationDocuments,
  validate(registerPharmacySchema), controller.register);
pharmaciesRouter.get('/mine', authenticate, authorize('pharmacy_owner'), controller.getOwned);
pharmaciesRouter.patch('/mine', authenticate, authorize('pharmacy_owner'),
  validate(updatePharmacySchema), controller.updateOwned);
pharmaciesRouter.get('/admin', authenticate, authorize('admin'), validate(adminPharmacyQuerySchema, 'query'), controller.adminList);
pharmaciesRouter.get('/admin/:id', authenticate, authorize('admin'), validate(pharmacyIdSchema, 'params'), controller.getAdminById);
pharmaciesRouter.post('/admin/:id/verify', authenticate, authorize('admin'), validate(pharmacyIdSchema, 'params'), validate(verificationSchema), controller.verify);
pharmaciesRouter.get('/:id/documents/:documentId', authenticate, validate(documentParamsSchema, 'params'), controller.getDocument);
pharmaciesRouter.get('/:id', validate(pharmacyIdSchema, 'params'), controller.getPublicById);
