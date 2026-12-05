import dotenv from 'dotenv';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

export const serverRoot = fileURLToPath(new URL('../../', import.meta.url));
dotenv.config({ path: path.join(serverRoot, '.env') });

function required(name, { allowEmpty = false } = {}) {
  const value = process.env[name];
  if (value === undefined || (!allowEmpty && value.trim() === '')) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function integer(name, fallback) {
  const value = process.env[name] ?? fallback;
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed < 1) {
    throw new Error(`${name} must be a positive integer`);
  }
  return parsed;
}

export const env = {
  nodeEnv: process.env.NODE_ENV ?? 'development',
  port: integer('PORT', 3000),
  clientOrigin: process.env.CLIENT_ORIGIN ?? 'http://localhost:5173',
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '1d',
  uploadDir: process.env.UPLOAD_DIR ?? path.join(serverRoot, 'uploads', 'verification'),
  db: {
    host: process.env.DB_HOST ?? 'localhost',
    port: integer('DB_PORT', 3306),
    user: process.env.DB_USER ?? 'root',
    password: process.env.DB_PASSWORD ?? '',
    database: process.env.DB_NAME ?? 'pharmalink',
    connectionLimit: integer('DB_CONNECTION_LIMIT', 10),
  },
};

export function assertSecrets() {
  required('JWT_SECRET');
  if (env.jwtSecret.length < 32) throw new Error('JWT_SECRET must be at least 32 characters');
  if (env.nodeEnv === 'production') {
    required('DB_PASSWORD');
    if (env.clientOrigin.startsWith('http://')) {
      throw new Error('CLIENT_ORIGIN must use HTTPS in production');
    }
  }
}

export { path };
