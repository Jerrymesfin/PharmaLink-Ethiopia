import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import { adminAccountParamsSchema, adminAccountQuerySchema, auditQuerySchema, updateAccountSchema } from './validation.js';

export const adminRouter = Router();

adminRouter.use(authenticate, authorize('admin'));
adminRouter.get('/accounts', validate(adminAccountQuerySchema, 'query'), controller.listAccounts);
adminRouter.patch('/accounts/:userId', validate(adminAccountParamsSchema, 'params'),
  validate(updateAccountSchema), controller.updateAccount);
adminRouter.get('/audit-logs', validate(auditQuerySchema, 'query'), controller.listAuditLogs);
