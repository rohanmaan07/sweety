import { Router } from 'express';
import { loginSchema, registerSchema, validate } from '../lib/validation.js';
import { endSession, requireAuth, startSession } from '../middleware/auth.js';
import { createUser, verifyLogin } from '../services/users.js';

export const authRouter = Router();

authRouter.post('/register', async (req, res) => {
  const user = await createUser(validate(registerSchema, req.body));
  startSession(res, user.id);
  res.status(201).json({ user });
});

authRouter.post('/login', async (req, res) => {
  const user = await verifyLogin(validate(loginSchema, req.body));
  startSession(res, user.id);
  res.json({ user });
});

authRouter.post('/logout', (req, res) => {
  endSession(res);
  res.status(204).end();
});

authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});
