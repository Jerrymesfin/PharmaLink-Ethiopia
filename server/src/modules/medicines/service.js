import { ApiError } from '../../utils/ApiError.js';

const columns = 'id, name, description, strength, dosage_form, is_active, created_at, updated_at';

function medicineJson(medicine) {
  return {
    id: medicine.id,
    name: medicine.name,
    description: medicine.description,
    strength: medicine.strength,
    dosageForm: medicine.dosage_form,
    isActive: Boolean(medicine.is_active),
    createdAt: medicine.created_at,
    updatedAt: medicine.updated_at,
  };
}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

export async function search(pool, { q, city, page, limit }) {
  const conditions = ['m.is_active = TRUE'];
  const params = [];
  if (q) {
    conditions.push('(m.name LIKE ? OR m.description LIKE ? OR m.strength LIKE ? OR m.dosage_form LIKE ?)');
    const pattern = `%${escapeLike(q)}%`;
    params.push(pattern, pattern, pattern, pattern);
  }
  if (city) {
    conditions.push(`EXISTS (
      SELECT 1 FROM listings l JOIN pharmacies p ON p.id = l.pharmacy_id
      WHERE l.medicine_id = m.id AND l.is_active = TRUE AND p.verification_status = 'approved' AND p.city = ?
    )`);
    params.push(city);
  }
  params.push(limit, (page - 1) * limit);
  const [rows] = await pool.query(
    `SELECT ${columns.split(', ').map((column) => `m.${column}`).join(', ')},
            COUNT(*) OVER() AS total_count
     FROM medicines m
     WHERE ${conditions.join(' AND ')}
     ORDER BY m.name, m.strength
     LIMIT ? OFFSET ?`,
    params,
  );
  const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
  return {
    medicines: rows.map(medicineJson),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getPublicById(pool, id) {
  const [[medicine]] = await pool.query(
    `SELECT ${columns} FROM medicines WHERE id = ? AND is_active = TRUE`,
    [id],
  );
  if (!medicine) throw new ApiError(404, 'Medicine not found');
  const [listings] = await pool.query(
    `SELECT l.id, l.price, l.availability_status, l.available_quantity, l.availability_updated_at,
            p.id AS pharmacy_id, p.name AS pharmacy_name, p.address, p.city, p.phone,
            p.operating_hours, p.verification_status
     FROM listings l
     JOIN pharmacies p ON p.id = l.pharmacy_id
     WHERE l.medicine_id = ? AND l.is_active = TRUE AND p.verification_status = 'approved'
     ORDER BY l.price, p.name`,
    [id],
  );
  return {
    ...medicineJson(medicine),
    listings: listings.map((listing) => ({
      id: listing.id,
      price: listing.price,
      availabilityStatus: listing.availability_status,
      availableQuantity: listing.available_quantity,
      availabilityUpdatedAt: listing.availability_updated_at,
      pharmacy: {
        id: listing.pharmacy_id,
        name: listing.pharmacy_name,
        address: listing.address,
        city: listing.city,
        phone: listing.phone,
        operatingHours: listing.operating_hours,
        verificationStatus: listing.verification_status,
      },
    })),
  };
}

export async function adminSearch(pool, { q, page, limit }) {
  const conditions = [];
  const params = [];
  if (q) {
    conditions.push('(name LIKE ? OR strength LIKE ? OR dosage_form LIKE ?)');
    const pattern = `%${escapeLike(q)}%`;
    params.push(pattern, pattern, pattern);
  }
  params.push(limit, (page - 1) * limit);
  const [rows] = await pool.query(
    `SELECT ${columns}, COUNT(*) OVER() AS total_count FROM medicines
     ${conditions.length ? `WHERE ${conditions.join(' AND ')}` : ''}
     ORDER BY name, strength LIMIT ? OFFSET ?`,
    params,
  );
  const total = rows.length > 0 ? Number(rows[0].total_count) : 0;
  return {
    medicines: rows.map(medicineJson),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function getAdminById(pool, id) {
  const [[medicine]] = await pool.query(`SELECT ${columns} FROM medicines WHERE id = ?`, [id]);
  if (!medicine) throw new ApiError(404, 'Medicine not found');
  return medicineJson(medicine);
}

export async function create(pool, { name, description = null, strength = '', dosageForm = '' }) {
  try {
    const [result] = await pool.query(
      `INSERT INTO medicines (name, description, strength, dosage_form) VALUES (?, ?, ?, ?)`,
      [name, description, strength, dosageForm],
    );
    return getAdminById(pool, result.insertId);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'This medicine already exists in the catalog');
    throw error;
  }
}

export async function update(pool, id, { name, description, strength, dosageForm }) {
  try {
    const [result] = await pool.query(
      `UPDATE medicines SET name = COALESCE(?, name), description = COALESCE(?, description),
       strength = COALESCE(?, strength), dosage_form = COALESCE(?, dosage_form)
       WHERE id = ?`,
      [name ?? null, description ?? null, strength ?? null, dosageForm ?? null, id],
    );
    if (result.affectedRows === 0) await getAdminById(pool, id);
    return await getAdminById(pool, id);
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'This medicine already exists in the catalog');
    throw error;
  }
}

export async function deactivate(pool, id) {
  const [result] = await pool.query('UPDATE medicines SET is_active = FALSE WHERE id = ?', [id]);
  if (result.affectedRows === 0) await getAdminById(pool, id);
  return getAdminById(pool, id);
}
