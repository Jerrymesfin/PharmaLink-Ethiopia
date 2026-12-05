import bcrypt from 'bcrypt';
import { ApiError } from '../../utils/ApiError.js';
import { publicUser } from '../users/userSerializer.js';

const userColumns = 'id, email, role, full_name, phone, is_active, token_version';

export async function register(pool, { email, password, fullName = null, phone = null }) {
  const passwordHash = await bcrypt.hash(password, 12);
  let userId;
  try {
    const [result] = await pool.query(
      `INSERT INTO users (email, password_hash, role, full_name, phone)
       VALUES (?, ?, 'customer', ?, ?)`,
      [email, passwordHash, fullName, phone],
    );
    userId = result.insertId;
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') throw new ApiError(409, 'Email is already registered');
    throw error;
  }
  const [[user]] = await pool.query(
    `SELECT ${userColumns} FROM users WHERE id = ?`,
    [userId],
  );
  return { user: publicUser(user), tokenUser: user };
}

export async function login(pool, { email, password }) {
  const [[user]] = await pool.query(
    `SELECT ${userColumns}, password_hash FROM users WHERE email = ?`,
    [email],
  );
  if (!user || !user.is_active || !(await bcrypt.compare(password, user.password_hash))) {
    throw new ApiError(401, 'Invalid email or password');
  }
  return { user: publicUser(user), tokenUser: user };
}
