import jwt from 'jsonwebtoken';
import { createSessionToken, SESSION_COOKIE, sessionCookieOptions } from '../../utils/session.js';

export function setSession(res, tokenUser) {
  const token = createSessionToken(tokenUser);
  const { exp, iat } = jwt.decode(token);
  res.cookie(SESSION_COOKIE, token, {
    ...sessionCookieOptions(),
    maxAge: (exp - iat) * 1000,
  });
}

export function clearSession(res) {
  res.clearCookie(SESSION_COOKIE, sessionCookieOptions());
}
