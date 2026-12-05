import { Router } from 'express';
import { authenticate, authorize } from '../../middleware/auth.js';
import { validate } from '../../middleware/validate.js';
import * as controller from './controller.js';
import { updateCredentialsSchema, updateProfileSchema } from './validation.js';

export const usersRouter = Router();

usersRouter.use(authenticate);
usersRouter.get('/me', controller.getMe);
usersRouter.patch('/me', validate(updateProfileSchema), controller.updateMe);
usersRouter.put('/me/credentials', validate(updateCredentialsSchema), controller.updateMyCredentials);
usersRouter.get('/:userId', authorize('admin'), controller.getUser);
