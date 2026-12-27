import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { HttpError } from '../lib/errors.js';
import { findUserById } from '../services/users.js';

const COOKIE_NAME = 'token';
const SESSION_SECONDS = 7 * 24 * 60 * 60;

const cookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: process.env.NODE_ENV === 'production',
};

export function startSession(res, userId) {
  const token = jwt.sign({}, config.jwtSecret, {
    subject: String(userId),
    expiresIn: SESSION_SECONDS,
  });
  res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: SESSION_SECONDS * 1000 });
}

export function endSession(res) {
  res.clearCookie(COOKIE_NAME, cookieOptions);
}

function readUserId(token) {
  try {
    return Number(jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] }).sub);
  } catch {
    return null;
  }
}

export async function requireAuth(req, res, next) {
  const userId = readUserId(req.cookies[COOKIE_NAME]);
  const user = userId && (await findUserById(userId));
  if (!user) throw new HttpError(401, 'Please log in to continue.');
  req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (req.user.role !== role) {
      throw new HttpError(403, `Only a ${role.toLowerCase()} account can do this.`);
    }
    next();
  };
}
