import * as service from './service.js';
import { setSession, clearSession } from './cookies.js';
import { loginSchema, registerSchema } from './validation.js';
import { publicUser } from '../users/userSerializer.js';

export async function register(req, res) {
  const { user, tokenUser } = await service.register(req.app.locals.pool, req.validated);
  setSession(res, tokenUser);
  res.status(201).json({ user });
}

export async function login(req, res) {
  const { user, tokenUser } = await service.login(req.app.locals.pool, req.validated);
  setSession(res, tokenUser);
  res.json({ user });
}

export async function logout(req, res) {
  await req.app.locals.pool.query(
    'UPDATE users SET token_version = token_version + 1 WHERE id = ?',
    [req.user.id],
  );
  clearSession(res);
  res.status(204).send();
}

export async function session(req, res) {
  res.json({ user: publicUser(req.user) });
}
