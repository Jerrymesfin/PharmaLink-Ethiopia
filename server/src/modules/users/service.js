import bcrypt from 'bcrypt';
import { ApiError } from '../../utils/ApiError.js';
import { publicUser } from '../users/userSerializer.js';

const userColumns = 'id, email, role, full_name, phone, is_active, token_version';

export async function getById(pool, userId) {
  const [[user]] = await pool.query(`SELECT ${userColumns} FROM users WHERE id = ?`, [userId]);
  if (!user) throw new ApiError(404, 'User not found');
  return publicUser(user);
}

export async function updateProfile(pool, userId, { fullName, phone }) {
  await pool.query(
    `UPDATE users SET full_name = COALESCE(?, full_name), phone = COALESCE(?, phone)
     WHERE id = ?`,
    [fullName ?? null, phone ?? null, userId],
  );
  return getById(pool, userId);
}

export async function updateCredentials(pool, user, { email, currentPassword, newPassword }) {
  const nextEmail = (email ?? user.email).toLowerCase();
  if (nextEmail !== user.email.toLowerCase()) {
    const [[existing]] = await pool.query('SELECT id FROM users WHERE email = ?', [nextEmail]);
    if (existing) throw new ApiError(409, 'Email is already registered');
  }

  const [[stored]] = await pool.query(
    'SELECT password_hash, token_version FROM users WHERE id = ?',
    [user.id],
  );
  if (!stored || !(await bcrypt.compare(currentPassword, stored.password_hash))) {
    throw new ApiError(401, 'Current password is incorrect');
  }

  const passwordHash = await bcrypt.hash(newPassword, 12);
  let result;
  try {
    [result] = await pool.query(
      `UPDATE users
       SET email = ?, password_hash = ?, token_version = token_version + 1
       WHERE id = ? AND token_version = ?`,
      [nextEmail, passwordHash, user.id, user.token_version],
    );
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'Email is already registered');
    throw error;
  }
  if (result.affectedRows === 0) {
    throw new ApiError(409, 'Account credentials changed; please retry');
  }
  const [[updated]] = await pool.query(
    `SELECT ${userColumns} FROM users WHERE id = ?`,
    [user.id],
  );
  return { user: publicUser(updated), tokenUser: updated };
}
