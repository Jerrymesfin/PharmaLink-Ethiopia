import { ApiError } from '../../utils/ApiError.js';
import { publicUser } from '../users/userSerializer.js';

const userColumns = 'u.id, u.email, u.role, u.full_name, u.phone, u.is_active, u.created_at, u.updated_at';

function accountJson(user) {
  return {
    ...publicUser(user),
    isActive: Boolean(user.is_active),
    pharmacy: user.pharmacy_id ? {
      id: user.pharmacy_id,
      name: user.pharmacy_name,
      verificationStatus: user.verification_status,
    } : null,
  };
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function listAccounts(pool, { role, isActive, q, page, limit }) {
  const conditions = [];
  const params = [];
  if (role) {
    conditions.push('u.role = ?');
    params.push(role);
  }
  if (isActive !== undefined) {
    conditions.push('u.is_active = ?');
    params.push(isActive);
  }
  if (q) {
    conditions.push('(u.email LIKE ? OR u.full_name LIKE ? OR u.phone LIKE ?)');
    const pattern = `%${escapeLike(q)}%`;
    params.push(pattern, pattern, pattern);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM users u ${where}`, params);
  const [rows] = await pool.query(
    `SELECT ${userColumns}, p.id AS pharmacy_id, p.name AS pharmacy_name, p.verification_status
     FROM users u LEFT JOIN pharmacies p ON p.owner_user_id = u.id
     ${where} ORDER BY u.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return {
    accounts: rows.map(accountJson),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function updateAccount(pool, adminUserId, userId, data) {
  if (userId === adminUserId) throw new ApiError(403, 'Administrators cannot modify their own account here');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[user]] = await connection.query(
      'SELECT role, full_name, phone, is_active FROM users WHERE id = ? FOR UPDATE',
      [userId],
    );
    if (!user) throw new ApiError(404, 'Account not found');
    if (user.role === 'admin') throw new ApiError(403, 'Administrator accounts cannot be modified here');
    const fullName = data.fullName === undefined ? user.full_name : data.fullName;
    const phone = data.phone === undefined ? user.phone : data.phone;
    const isActive = data.isActive === undefined ? user.is_active : data.isActive;
    const statusChanged = Boolean(user.is_active) !== Boolean(isActive);
    await connection.query(
      `UPDATE users SET full_name = ?, phone = ?, is_active = ?, token_version = token_version + ?
       WHERE id = ?`,
      [fullName, phone, isActive, statusChanged ? 1 : 0, userId],
    );
    await connection.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, details)
       VALUES (?, 'account.updated', 'user', ?, ?)`,
      [adminUserId, userId, JSON.stringify({
        previous: { fullName: user.full_name, phone: user.phone, isActive: Boolean(user.is_active) },
        current: { fullName, phone, isActive: Boolean(isActive) },
      })],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  const [[updated]] = await pool.query(
    `SELECT ${userColumns}, p.id AS pharmacy_id, p.name AS pharmacy_name, p.verification_status
     FROM users u LEFT JOIN pharmacies p ON p.owner_user_id = u.id WHERE u.id = ?`,
    [userId],
  );
  return accountJson(updated);
}

export async function listAuditLogs(pool, { action, entityType, entityId, page, limit }) {
  const conditions = [];
  const params = [];
  if (action) {
    conditions.push('a.action = ?');
    params.push(action);
  }
  if (entityType) {
    conditions.push('a.entity_type = ?');
    params.push(entityType);
  }
  if (entityId) {
    conditions.push('a.entity_id = ?');
    params.push(entityId);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM audit_logs a ${where}`, params);
  const [rows] = await pool.query(
    `SELECT a.id, a.admin_user_id, a.action, a.entity_type, a.entity_id, a.details, a.created_at,
            u.email AS admin_email
     FROM audit_logs a JOIN users u ON u.id = a.admin_user_id
     ${where} ORDER BY a.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return {
    auditLogs: rows.map((log) => ({
      id: log.id,
      adminUserId: log.admin_user_id,
      adminEmail: log.admin_email,
      action: log.action,
      entityType: log.entity_type,
      entityId: log.entity_id,
      details: typeof log.details === 'string' ? JSON.parse(log.details) : log.details,
      createdAt: log.created_at,
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}
