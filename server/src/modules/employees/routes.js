import { Router } from 'express';
import { authenticate, authorize, authorizePharmacy } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import { createEmployeeSchema, employeeParamsSchema, pharmacyParamsSchema } from './validation.js';

export const employeesRouter = Router();

const ownerOnly = [authenticate, authorize('pharmacy_owner'), authorizePharmacy()];

employeesRouter.post('/pharmacies/:pharmacyId/employees', ...ownerOnly,
  validate(pharmacyParamsSchema, 'params'), validate(createEmployeeSchema), controller.create);
employeesRouter.get('/pharmacies/:pharmacyId/employees', ...ownerOnly,
  validate(pharmacyParamsSchema, 'params'), controller.list);
employeesRouter.post('/pharmacies/:pharmacyId/employees/:employeeId/deactivate', ...ownerOnly,
  validate(employeeParamsSchema, 'params'), controller.deactivate);
