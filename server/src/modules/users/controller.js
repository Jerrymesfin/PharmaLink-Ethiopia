import { ApiError } from '../../utils/ApiError.js';
import * as service from './service.js';
import { publicUser } from './userSerializer.js';
import { setSession } from '../auth/cookies.js';

export async function getMe(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function getUser(req, res) {
  const userId = Number(req.params.userId);
  if (!Number.isSafeInteger(userId) || userId < 1) throw new ApiError(404, 'User not found');
  const user = await service.getById(req.app.locals.pool, userId);
  res.json({ user });
}

export async function updateMe(req, res) {
  const user = await service.updateProfile(req.app.locals.pool, req.user.id, req.validated);
  res.json({ user });
}

export async function updateMyCredentials(req, res) {
  const { user, tokenUser } = await service.updateCredentials(
    req.app.locals.pool,
    req.user,
    req.validated,
  );
  setSession(res, tokenUser);
  res.json({ user });
}
