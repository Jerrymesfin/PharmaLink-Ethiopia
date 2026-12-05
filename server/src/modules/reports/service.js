import { ApiError } from '../../utils/ApiError.js';

function reportJson(report) {
  return {
    id: report.id,
    reporterUserId: report.reporter_user_id,
    reporter: report.reporter_email ? { email: report.reporter_email, fullName: report.reporter_name } : null,
    description: report.description,
    targetType: report.target_type,
    targetId: report.target_id,
    status: report.status,
    actionTaken: report.action_taken,
    createdAt: report.created_at,
    updatedAt: report.updated_at,
  };
}

const columns = `r.id, r.reporter_user_id, r.description, r.target_type, r.target_id, r.status,
  r.action_taken, r.created_at, r.updated_at, u.email AS reporter_email, u.full_name AS reporter_name`;

async function validateTarget(pool, { targetType, targetId }) {
  if (targetType === 'other') return;
  const tables = { medicine: 'medicines', pharmacy: 'pharmacies', listing: 'listings' };
  const [[target]] = await pool.query(`SELECT id FROM ${tables[targetType]} WHERE id = ?`, [targetId]);
  if (!target) throw new ApiError(404, 'Report target not found');
}

export async function submit(pool, user, data) {
  await validateTarget(pool, data);
  const [result] = await pool.query(
    `INSERT INTO reports (reporter_user_id, description, target_type, target_id)
     VALUES (?, ?, ?, ?)`,
    [user?.id ?? null, data.description, data.targetType, data.targetId ?? null],
  );
  const [[report]] = await pool.query(
    `SELECT ${columns} FROM reports r LEFT JOIN users u ON u.id = r.reporter_user_id WHERE r.id = ?`,
    [result.insertId],
  );
  return reportJson(report);
}

export async function list(pool, { status, targetType, page, limit }) {
  const conditions = [];
  const params = [];
  if (status) {
    conditions.push('r.status = ?');
    params.push(status);
  }
  if (targetType) {
    conditions.push('r.target_type = ?');
    params.push(targetType);
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM reports r ${where}`, params);
  const [rows] = await pool.query(
    `SELECT ${columns} FROM reports r LEFT JOIN users u ON u.id = r.reporter_user_id
     ${where} ORDER BY r.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return {
    reports: rows.map(reportJson),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getById(pool, id) {
  const [[report]] = await pool.query(
    `SELECT ${columns} FROM reports r LEFT JOIN users u ON u.id = r.reporter_user_id WHERE r.id = ?`,
    [id],
  );
  if (!report) throw new ApiError(404, 'Report not found');
  return reportJson(report);
}

export async function update(pool, adminUserId, id, { status, actionTaken }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[report]] = await connection.query(
      'SELECT status, action_taken FROM reports WHERE id = ? FOR UPDATE',
      [id],
    );
    if (!report) throw new ApiError(404, 'Report not found');
    const nextStatus = status ?? report.status;
    const allowed = {
      open: ['open', 'under_review', 'resolved', 'dismissed'],
      under_review: ['under_review', 'resolved', 'dismissed'],
      resolved: ['resolved'],
      dismissed: ['dismissed'],
    };
    if (!allowed[report.status].includes(nextStatus)) {
      throw new ApiError(409, 'This report status transition is not allowed');
    }
    const nextAction = actionTaken === undefined ? report.action_taken : actionTaken;
    await connection.query(
      'UPDATE reports SET status = ?, action_taken = ? WHERE id = ?',
      [nextStatus, nextAction, id],
    );
    await connection.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, details)
       VALUES (?, ?, 'report', ?, ?)`,
      [adminUserId, `report.${nextStatus}`, id,
        JSON.stringify({ previousStatus: report.status, status: nextStatus, actionTaken: nextAction })],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getById(pool, id);
}
