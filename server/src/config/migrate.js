
import { createHash } from 'node:crypto';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { closePool, pool } from './db.js';
import { serverRoot } from './env.js';

const migrationsDirectory = path.join(serverRoot, 'migrations');
const lockName = 'pharmalink:migrations';

async function run() {
  const connection = await pool.getConnection();
  let locked = false;

  try {
    const [[{ acquired }]] = await connection.query(
      'SELECT GET_LOCK(?, 30) AS acquired',
      [lockName],
    );

    if (acquired !== 1) {
      throw new Error('Could not acquire migration lock');
    }

    locked = true;

    await connection.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name VARCHAR(255) NOT NULL PRIMARY KEY,
        checksum CHAR(64) NOT NULL,
        applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4
    `);

    const files = (await readdir(migrationsDirectory))
      .filter((name) => name.endsWith('.sql'))
      .sort();

    if (files.length === 0) {
      throw new Error('No SQL migrations found');
    }

    for (const name of files) {
      const sql = await readFile(path.join(migrationsDirectory, name), 'utf8');
      const checksum = createHash('sha256').update(sql).digest('hex');

      const [existing] = await connection.query(
        'SELECT checksum FROM schema_migrations WHERE name = ?',
        [name],
      );

      if (existing.length > 0) {
        if (existing[0].checksum !== checksum) {
          throw new Error(`Migration has changed after being applied: ${name}`);
        }

        console.log(`Already applied: ${name}`);
        continue;
      }

      console.log(`Applying: ${name}`);

      if (name === '003_active_medicine_listing_guard.sql') {
        await connection.query(sql);
      } else {
        const statements = sql
          .split(';')
          .map((statement) => statement.trim())
          .filter(Boolean);

        for (const statement of statements) {
          await connection.query(statement);
        }
      }

      await connection.query(
        'INSERT INTO schema_migrations (name, checksum) VALUES (?, ?)',
        [name, checksum],
      );
    }

    console.log('Migrations are up to date');
  } finally {
    if (locked) {
      await connection.query('SELECT RELEASE_LOCK(?)', [lockName]);
    }

    connection.release();
  }
}

run()
  .catch((error) => {
    console.error('Migration failed:', error.message);
    process.exitCode = 1;
  })
  .finally(closePool);
