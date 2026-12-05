import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { ApiError } from './ApiError.js';

export const SESSION_COOKIE = 'pharmalink_session';

function secret() {
  if (!env.jwtSecret || env.jwtSecret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters');
  }
  return env.jwtSecret;
}

export function createSessionToken(user) {
  return jwt.sign(
    { sub: String(user.id), ver: user.token_version },
    secret(),
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' },
  );
}

export function verifySessionToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, secret(), { algorithms: ['HS256'] });
  } catch {
    throw new ApiError(401, 'Authentication required');
  }
  const userId = Number(payload.sub);
  if (!Number.isSafeInteger(userId) || userId < 1 || !Number.isInteger(payload.ver)) {
    throw new ApiError(401, 'Authentication required');
  }
  return { userId, tokenVersion: payload.ver };
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: env.nodeEnv === 'production',
    sameSite: 'strict',
    path: '/api',
  };
}
