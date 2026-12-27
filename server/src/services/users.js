import bcrypt from 'bcrypt';
import { pool } from '../db/pool.js';
import { HttpError, isUniqueViolation } from '../lib/errors.js';

const SALT_ROUNDS = 10;
const placeholderHash = bcrypt.hashSync('no-such-user', SALT_ROUNDS);

export const hashPassword = (password) => bcrypt.hash(password, SALT_ROUNDS);

export async function createUser({ name, email, password, role }) {
  const passwordHash = await hashPassword(password);
  try {
    const { rows } = await pool.query(
      `INSERT INTO users (name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role`,
      [name, email, passwordHash, role],
    );
    return rows[0];
  } catch (error) {
    if (!isUniqueViolation(error)) throw error;
    const message = 'An account with this email already exists.';
    throw new HttpError(409, message, { email: message });
  }
}

export async function verifyLogin({ email, password }) {
  const { rows } = await pool.query(
    'SELECT id, name, email, role, password_hash FROM users WHERE email = $1',
    [email],
  );
  const user = rows[0];
  const matches = await bcrypt.compare(password, user?.password_hash ?? placeholderHash);
  if (!user || !matches) throw new HttpError(401, 'Incorrect email or password.');
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export async function findUserById(id) {
  const { rows } = await pool.query('SELECT id, name, email, role FROM users WHERE id = $1', [
    id,
  ]);
  return rows[0];
}
