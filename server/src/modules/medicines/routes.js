import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import {
  adminSearchQuerySchema, createMedicineSchema, medicineIdSchema,
  searchQuerySchema, updateMedicineSchema,
} from './validation.js';

export const medicinesRouter = Router();

medicinesRouter.get('/search', validate(searchQuerySchema, 'query'), controller.search);
medicinesRouter.get('/admin', authenticate, authorize('admin'), validate(adminSearchQuerySchema, 'query'), controller.adminSearch);
medicinesRouter.post('/', authenticate, authorize('admin'), validate(createMedicineSchema), controller.create);
medicinesRouter.get('/:id', validate(medicineIdSchema, 'params'), controller.getPublicById);
medicinesRouter.get('/admin/:id', authenticate, authorize('admin'), validate(medicineIdSchema, 'params'), controller.getAdminById);
medicinesRouter.patch('/:id', authenticate, authorize('admin'), validate(medicineIdSchema, 'params'), validate(updateMedicineSchema), controller.update);
medicinesRouter.post('/:id/deactivate', authenticate, authorize('admin'), validate(medicineIdSchema, 'params'), controller.deactivate);
