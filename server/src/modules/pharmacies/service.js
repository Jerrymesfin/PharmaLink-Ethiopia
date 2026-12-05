import { ApiError } from '../../utils/ApiError.js';
import { removeStoredDocuments, storeDocuments } from './documents.js';

function pharmacyJson(pharmacy, { internal = false } = {}) {
  const result = {
    id: pharmacy.id,
    name: pharmacy.name,
    address: pharmacy.address,
    city: pharmacy.city,
    phone: pharmacy.phone,
    operatingHours: pharmacy.operating_hours,
    verificationStatus: pharmacy.verification_status,
    createdAt: pharmacy.created_at,
    updatedAt: pharmacy.updated_at,
  };
  if (internal) {
    result.ownerUserId = pharmacy.owner_user_id;
    result.rejectionReason = pharmacy.rejection_reason;
  }
  return result;
}

function documentJson(document) {
  return { id: document.id, originalName: document.original_name, createdAt: document.created_at };
}

export async function register(pool, user, data, files) {
  const connection = await pool.getConnection();
  const stored = [];
  try {
    await connection.beginTransaction();
    const [[account]] = await connection.query('SELECT role FROM users WHERE id = ? FOR UPDATE', [user.id]);
    if (!account || account.role !== 'customer') {
      throw new ApiError(409, 'This account is already registered as a pharmacy or staff member');
    }
    const [result] = await connection.query(
      `INSERT INTO pharmacies (owner_user_id, name, address, city, phone, operating_hours, verification_status)
       VALUES (?, ?, ?, ?, ?, ?, 'pending')`,
      [user.id, data.name, data.address, data.city, data.phone, data.operatingHours],
    );
    const pharmacyId = result.insertId;
    await connection.query("UPDATE users SET role = 'pharmacy_owner' WHERE id = ?", [user.id]);
    const documents = await storeDocuments(pharmacyId, files);
    stored.push(...documents);
    for (const document of documents) {
      await connection.query(
        'INSERT INTO verification_documents (pharmacy_id, file_path, original_name) VALUES (?, ?, ?)',
        [pharmacyId, document.filePath, document.originalName],
      );
    }
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    await removeStoredDocuments(stored);
    throw error;
  } finally {
    connection.release();
  }
  return getOwned(pool, user.id);
}

export async function getOwned(pool, ownerUserId) {
  const [[pharmacy]] = await pool.query(
    'SELECT * FROM pharmacies WHERE owner_user_id = ?',
    [ownerUserId],
  );
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  const [documents] = await pool.query(
    'SELECT id, original_name, created_at FROM verification_documents WHERE pharmacy_id = ? ORDER BY id',
    [pharmacy.id],
  );
  return { ...pharmacyJson(pharmacy, { internal: true }), documents: documents.map(documentJson) };
}

export async function getPublicById(pool, id) {
  const [[pharmacy]] = await pool.query('SELECT * FROM pharmacies WHERE id = ?', [id]);
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  return pharmacyJson(pharmacy);
}

export async function updateOwned(pool, ownerUserId, data) {
  const [result] = await pool.query(
    `UPDATE pharmacies SET name = COALESCE(?, name), address = COALESCE(?, address),
       city = COALESCE(?, city), phone = COALESCE(?, phone), operating_hours = COALESCE(?, operating_hours)
     WHERE owner_user_id = ?`,
    [data.name ?? null, data.address ?? null, data.city ?? null, data.phone ?? null,
      data.operatingHours ?? null, ownerUserId],
  );
  if (result.affectedRows === 0 && !result.changedRows) {
    const [[exists]] = await pool.query('SELECT id FROM pharmacies WHERE owner_user_id = ?', [ownerUserId]);
    if (!exists) throw new ApiError(404, 'Pharmacy not found');
  }
  return getOwned(pool, ownerUserId);
}

export async function adminList(pool, { status, page, limit }) {
  const params = status ? [status] : [];
  const where = status ? 'WHERE p.verification_status = ?' : '';
  const [[{ total }]] = await pool.query(`SELECT COUNT(*) AS total FROM pharmacies p ${where}`, params);
  const [rows] = await pool.query(
    `SELECT p.*, u.email AS owner_email, u.full_name AS owner_name
     FROM pharmacies p JOIN users u ON u.id = p.owner_user_id
     ${where}
     ORDER BY p.created_at DESC LIMIT ? OFFSET ?`,
    [...params, limit, (page - 1) * limit],
  );
  return {
    pharmacies: rows.map((pharmacy) => ({
      ...pharmacyJson(pharmacy, { internal: true }),
      owner: { email: pharmacy.owner_email, fullName: pharmacy.owner_name },
    })),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getAdminById(pool, id) {
  const [[pharmacy]] = await pool.query(
    `SELECT p.*, u.email AS owner_email, u.full_name AS owner_name
     FROM pharmacies p JOIN users u ON u.id = p.owner_user_id WHERE p.id = ?`,
    [id],
  );
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  const [documents] = await pool.query(
    'SELECT id, original_name, created_at FROM verification_documents WHERE pharmacy_id = ? ORDER BY id',
    [id],
  );
  return {
    ...pharmacyJson(pharmacy, { internal: true }),
    owner: { email: pharmacy.owner_email, fullName: pharmacy.owner_name },
    documents: documents.map(documentJson),
  };
}

export async function verify(pool, adminUserId, pharmacyId, { decision, rejectionReason }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[pharmacy]] = await connection.query(
      'SELECT verification_status FROM pharmacies WHERE id = ? FOR UPDATE',
      [pharmacyId],
    );
    if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
    if (pharmacy.verification_status !== 'pending') {
      throw new ApiError(409, 'Only pending pharmacies can be reviewed');
    }
    const status = decision === 'approve' ? 'approved' : 'rejected';
    await connection.query(
      'UPDATE pharmacies SET verification_status = ?, rejection_reason = ? WHERE id = ?',
      [status, decision === 'reject' ? rejectionReason : null, pharmacyId],
    );
    await connection.query(
      `INSERT INTO audit_logs (admin_user_id, action, entity_type, entity_id, details)
       VALUES (?, ?, 'pharmacy', ?, ?)`,
      [adminUserId, `pharmacy.${status}`, pharmacyId,
        JSON.stringify({ previousStatus: pharmacy.verification_status, status, rejectionReason: rejectionReason ?? null })],
    );
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
  return getAdminById(pool, pharmacyId);
}

export async function getDocument(pool, id) {
  const [[document]] = await pool.query(
    'SELECT id, pharmacy_id, file_path, original_name FROM verification_documents WHERE id = ?',
    [id],
  );
  if (!document) throw new ApiError(404, 'Document not found');
  return document;
}

export async function userOwnsPharmacy(pool, userId, pharmacyId) {
  const [[pharmacy]] = await pool.query(
    'SELECT id FROM pharmacies WHERE id = ? AND owner_user_id = ?',
    [pharmacyId, userId],
  );
  return Boolean(pharmacy);
}
