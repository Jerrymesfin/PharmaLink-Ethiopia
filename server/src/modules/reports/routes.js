import { Router } from 'express';
import { authenticate, authorize, optionalAuthenticate } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import { adminReportQuerySchema, createReportSchema, reportIdSchema, updateReportSchema } from './validation.js';

export const reportsRouter = Router();

reportsRouter.post('/', optionalAuthenticate, validate(createReportSchema), controller.submit);
reportsRouter.get('/', authenticate, authorize('admin'), validate(adminReportQuerySchema, 'query'), controller.list);
reportsRouter.get('/:id', authenticate, authorize('admin'), validate(reportIdSchema, 'params'), controller.getById);
reportsRouter.patch('/:id', authenticate, authorize('admin'), validate(reportIdSchema, 'params'),
  validate(updateReportSchema), controller.update);
