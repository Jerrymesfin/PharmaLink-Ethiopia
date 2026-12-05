import cookieParser from 'cookie-parser';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { pool } from './config/db.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import { authRouter } from './modules/auth/routes.js';
import { usersRouter } from './modules/users/routes.js';
import { medicinesRouter } from './modules/medicines/routes.js';
import { pharmaciesRouter } from './modules/pharmacies/routes.js';
import { listingsRouter } from './modules/listings/routes.js';
import { employeesRouter } from './modules/employees/routes.js';
import { reportsRouter } from './modules/reports/routes.js';
import { adminRouter } from './modules/admin/routes.js';

export function createApp({ dbPool = pool } = {}) {
  const app = express();
  app.locals.pool = dbPool;

  app.disable('x-powered-by');
  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(cors({ origin: env.clientOrigin, credentials: true }));
  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', async (req, res, next) => {
    try {
      const connection = await req.app.locals.pool.getConnection();
      try {
        await connection.query('SELECT 1');
      } finally {
        connection.release();
      }
      res.json({ status: 'ok', database: 'connected' });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/medicines', medicinesRouter);
  app.use('/api/pharmacies', pharmaciesRouter);
  app.use('/api/listings', listingsRouter);
  app.use('/api', employeesRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', notFound);
  app.use(errorHandler);
  return app;
}
