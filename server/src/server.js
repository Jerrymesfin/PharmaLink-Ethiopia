import { createApp } from './app.js';
import { closePool } from './config/db.js';
import { assertProductionSecrets, env } from './config/env.js';

assertProductionSecrets();
const server = createApp().listen(env.port, () => {
  console.log(`PharmaLink API listening on http://localhost:${env.port}`);
});

async function shutdown(signal) {
  console.log(`${signal} received, shutting down`);
  server.close(async () => {
    try {
      await closePool();
      process.exit(0);
    } catch (error) {
      console.error('Failed to close database pool', error.code);
      process.exit(1);
    }
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
