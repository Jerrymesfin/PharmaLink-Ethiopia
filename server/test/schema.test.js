import test from 'node:test';
import assert from 'node:assert/strict';
import { closePool, pool } from '../src/config/db.js';

const tables = [
  'users', 'pharmacies', 'verification_documents', 'pharmacy_employees',
  'medicines', 'listings', 'reports', 'audit_logs', 'schema_migrations',
];

test.after(async () => closePool());

test('all required tables exist', async () => {
  const [rows] = await pool.query('SHOW TABLES');
  const names = new Set(rows.map((row) => Object.values(row)[0]));
  for (const table of tables) assert.ok(names.has(table), `Missing table: ${table}`);
});

test('listing foreign keys and unique constraints are enforced', async () => {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[{ id: userId }]] = await connection.query(
      "INSERT INTO users (email, password_hash, role) VALUES (?, ?, 'customer')",
      [`schema-${Date.now()}@example.com`, 'not-a-real-hash'],
    );
    const [[{ id: pharmacyId }]] = await connection.query(
      `INSERT INTO pharmacies (owner_user_id, name, address, city, phone, operating_hours)
       VALUES (?, 'Schema Test Pharmacy', 'Test Address', 'Addis Ababa', '+251900000000', '8am-8pm')`,
      [userId],
    );
    await assert.rejects(
      connection.query(
        `INSERT INTO listings (pharmacy_id, medicine_id, price, availability_status)
         VALUES (?, 999999999, 10, 'in_stock')`,
        [pharmacyId],
      ),
      { code: 'ER_NO_REFERENCED_ROW_2' },
    );
    const [[{ id: medicineId }]] = await connection.query(
      "INSERT INTO medicines (name, strength, dosage_form) VALUES (?, '500 mg', 'Tablet')",
      [`Schema Medicine ${Date.now()}`],
    );
    await connection.query(
      `INSERT INTO listings (pharmacy_id, medicine_id, price, availability_status)
       VALUES (?, ?, 10, 'in_stock')`,
      [pharmacyId, medicineId],
    );
    await assert.rejects(
      connection.query(
        `INSERT INTO listings (pharmacy_id, medicine_id, price, availability_status)
         VALUES (?, ?, 11, 'in_stock')`,
        [pharmacyId, medicineId],
      ),
      { code: 'ER_DUP_ENTRY' },
    );
    await assert.rejects(
      connection.query("UPDATE pharmacies SET verification_status = 'rejected', rejection_reason = NULL WHERE id = ?", [pharmacyId]),
      { code: 'ER_CHECK_CONSTRAINT_VIOLATED' },
    );
    await assert.rejects(
      connection.query('UPDATE listings SET price = -1 WHERE pharmacy_id = ?', [pharmacyId]),
      { code: 'ER_CHECK_CONSTRAINT_VIOLATED' },
    );
    await connection.query('UPDATE medicines SET is_active = FALSE WHERE id = ?', [medicineId]);
    await assert.rejects(
      connection.query(
        `INSERT INTO listings (pharmacy_id, medicine_id, price, availability_status)
         VALUES (?, ?, 10, 'in_stock')`,
        [pharmacyId, medicineId],
      ),
      { code: 'ER_SIGNAL_EXCEPTION' },
    );
    await connection.rollback();
  } finally {
    connection.release();
  }
});
