import bcrypt from 'bcrypt';
import { ApiError } from '../../utils/ApiError.js';

function employeeJson(row) {
  return {
    id: row.id,
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    phone: row.phone,
    permissions: typeof row.permissions === 'string' ? JSON.parse(row.permissions) : row.permissions,
    isActive: Boolean(row.is_active),
    createdAt: row.created_at,
  };
}

const employeeColumns = `e.id, e.user_id, e.pharmacy_id, e.permissions, e.is_active, e.created_at,
  u.email, u.full_name, u.phone`;

export async function create(pool, ownerUserId, pharmacyId, { email, password, fullName, phone = null, permissions }) {
  const passwordHash = await bcrypt.hash(password, 12);
  let userId;
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[pharmacy]] = await connection.query(
      'SELECT id FROM pharmacies WHERE id = ? AND owner_user_id = ? FOR UPDATE',
      [pharmacyId, ownerUserId],
    );
    if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
    const [userResult] = await connection.query(
      `INSERT INTO users (email, password_hash, role, full_name, phone)
       VALUES (?, ?, 'pharmacy_employee', ?, ?)`,
      [email, passwordHash, fullName, phone],
    );
    userId = userResult.insertId;
    await connection.query(
      'INSERT INTO pharmacy_employees (user_id, pharmacy_id, permissions) VALUES (?, ?, ?)',
      [userId, pharmacyId, JSON.stringify(permissions)],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'Email is already registered');
    throw error;
  } finally {
    connection.release();
  }
  const [[employee]] = await pool.query(
    `SELECT ${employeeColumns} FROM pharmacy_employees e JOIN users u ON u.id = e.user_id
     WHERE e.pharmacy_id = ? AND e.user_id = ?`,
    [pharmacyId, userId],
  );
  return employeeJson(employee);
}

export async function list(pool, pharmacyId) {
  const [rows] = await pool.query(
    `SELECT ${employeeColumns} FROM pharmacy_employees e JOIN users u ON u.id = e.user_id
     WHERE e.pharmacy_id = ? ORDER BY u.full_name, e.id`,
    [pharmacyId],
  );
  return rows.map(employeeJson);
}

export async function deactivate(pool, pharmacyId, employeeId) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[employee]] = await connection.query(
      'SELECT user_id, is_active FROM pharmacy_employees WHERE id = ? AND pharmacy_id = ? FOR UPDATE',
      [employeeId, pharmacyId],
    );
    if (!employee) throw new ApiError(404, 'Employee not found');
    if (employee.is_active) {
      await connection.query(
        'UPDATE pharmacy_employees SET is_active = FALSE WHERE id = ? AND pharmacy_id = ?',
        [employeeId, pharmacyId],
      );
      await connection.query('UPDATE users SET token_version = token_version + 1 WHERE id = ?', [employee.user_id]);
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const [[row]] = await pool.query(
    `SELECT ${employeeColumns} FROM pharmacy_employees e JOIN users u ON u.id = e.user_id
     WHERE e.pharmacy_id = ? AND e.id = ?`,
    [pharmacyId, employeeId],
  );
  return employeeJson(row);
}
