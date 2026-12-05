import { ApiError } from '../../utils/ApiError.js';

const listingColumns = `l.id, l.pharmacy_id, l.medicine_id, l.price, l.availability_status,
  l.available_quantity, l.availability_updated_at, l.is_active, l.created_at, l.updated_at,
  m.name AS medicine_name, m.strength, m.dosage_form, m.description`;

function listingJson(listing) {
  return {
    id: listing.id,
    pharmacyId: listing.pharmacy_id,
    medicineId: listing.medicine_id,
    medicine: {
      id: listing.medicine_id,
      name: listing.medicine_name,
      strength: listing.strength,
      dosageForm: listing.dosage_form,
      description: listing.description,
    },
    price: listing.price,
    availabilityStatus: listing.availability_status,
    availableQuantity: listing.available_quantity,
    availabilityUpdatedAt: listing.availability_updated_at,
    isActive: Boolean(listing.is_active),
    createdAt: listing.created_at,
    updatedAt: listing.updated_at,
  };
}

async function getScoped(pool, pharmacyId, listingId) {
  const [[listing]] = await pool.query(
    `SELECT ${listingColumns} FROM listings l JOIN medicines m ON m.id = l.medicine_id
     WHERE l.id = ? AND l.pharmacy_id = ?`,
    [listingId, pharmacyId],
  );
  if (!listing) throw new ApiError(404, 'Listing not found');
  return listingJson(listing);
}

export async function listPublicByMedicine(pool, medicineId) {
  const [listings] = await pool.query(
    `SELECT l.id, l.price, l.availability_status, l.available_quantity, l.availability_updated_at,
            p.id AS pharmacy_id, p.name AS pharmacy_name, p.address, p.city, p.phone,
            p.operating_hours, p.verification_status
     FROM listings l
     JOIN pharmacies p ON p.id = l.pharmacy_id
     JOIN medicines m ON m.id = l.medicine_id
     WHERE l.medicine_id = ? AND l.is_active = TRUE AND m.is_active = TRUE AND p.verification_status = 'approved'
     ORDER BY l.price, p.name`,
    [medicineId],
  );
  return listings.map((listing) => ({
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
  }));
}

export async function listPublicByPharmacy(pool, pharmacyId, { page, limit }) {
  const [[pharmacy]] = await pool.query(
    "SELECT id, verification_status FROM pharmacies WHERE id = ? AND verification_status = 'approved'",
    [pharmacyId],
  );
  if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
  const [[{ total }]] = await pool.query(
    `SELECT COUNT(*) AS total FROM listings l JOIN medicines m ON m.id = l.medicine_id
     WHERE l.pharmacy_id = ? AND l.is_active = TRUE AND m.is_active = TRUE`,
    [pharmacyId],
  );
  const [rows] = await pool.query(
    `SELECT ${listingColumns} FROM listings l JOIN medicines m ON m.id = l.medicine_id
     WHERE l.pharmacy_id = ? AND l.is_active = TRUE AND m.is_active = TRUE
     ORDER BY m.name, m.strength LIMIT ? OFFSET ?`,
    [pharmacyId, limit, (page - 1) * limit],
  );
  return {
    listings: rows.map(listingJson),
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  };
}

export async function listManaged(pool, pharmacyId) {
  const [rows] = await pool.query(
    `SELECT ${listingColumns} FROM listings l JOIN medicines m ON m.id = l.medicine_id
     WHERE l.pharmacy_id = ? ORDER BY m.name, m.strength`,
    [pharmacyId],
  );
  return rows.map(listingJson);
}

export async function create(pool, pharmacyId, { medicineId, price, availabilityStatus, availableQuantity }) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [[pharmacy]] = await connection.query(
      'SELECT verification_status FROM pharmacies WHERE id = ? FOR UPDATE',
      [pharmacyId],
    );
    if (!pharmacy) throw new ApiError(404, 'Pharmacy not found');
    if (pharmacy.verification_status !== 'approved') {
      throw new ApiError(403, 'Only approved pharmacies can create listings');
    }
    const [[medicine]] = await connection.query(
      'SELECT id FROM medicines WHERE id = ? AND is_active = TRUE',
      [medicineId],
    );
    if (!medicine) throw new ApiError(400, 'An active catalog medicine is required');
    let listingId;
    try {
      const [result] = await connection.query(
        `INSERT INTO listings (pharmacy_id, medicine_id, price, availability_status, available_quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [pharmacyId, medicineId, price, availabilityStatus, availableQuantity],
      );
      listingId = result.insertId;
    } catch (error) {
      if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'This pharmacy already has a listing for the medicine');
      throw error;
    }
    await connection.commit();
    return getScoped(pool, pharmacyId, listingId);
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

export async function updatePrice(pool, pharmacyId, listingId, { price }) {
  const [result] = await pool.query(
    'UPDATE listings SET price = ? WHERE id = ? AND pharmacy_id = ?',
    [price, listingId, pharmacyId],
  );
  if (result.affectedRows === 0) await getScoped(pool, pharmacyId, listingId);
  return getScoped(pool, pharmacyId, listingId);
}

export async function updateAvailability(pool, pharmacyId, listingId, { availabilityStatus, availableQuantity }) {
  const [result] = await pool.query(
    `UPDATE listings SET availability_status = ?, available_quantity = ?, availability_updated_at = CURRENT_TIMESTAMP
     WHERE id = ? AND pharmacy_id = ?`,
    [availabilityStatus, availableQuantity, listingId, pharmacyId],
  );
  if (result.affectedRows === 0) await getScoped(pool, pharmacyId, listingId);
  return getScoped(pool, pharmacyId, listingId);
}

export async function deactivate(pool, pharmacyId, listingId) {
  const [result] = await pool.query(
    'UPDATE listings SET is_active = FALSE WHERE id = ? AND pharmacy_id = ?',
    [listingId, pharmacyId],
  );
  if (result.affectedRows === 0) await getScoped(pool, pharmacyId, listingId);
  return getScoped(pool, pharmacyId, listingId);
}
