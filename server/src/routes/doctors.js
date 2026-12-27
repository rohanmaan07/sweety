import { Router } from 'express';
import { parseId } from '../lib/errors.js';
import { shareSchema, validate } from '../lib/validation.js';
import { addDoctor, listDoctors, removeDoctor } from '../services/sharing.js';

export const doctorsRouter = Router();

doctorsRouter.get('/', async (req, res) => {
  res.json({ doctors: await listDoctors(req.user.id) });
});

doctorsRouter.post('/', async (req, res) => {
  const { email } = validate(shareSchema, req.body);
  res.status(201).json({ doctor: await addDoctor(req.user.id, email) });
});

doctorsRouter.delete('/:id', async (req, res) => {
  await removeDoctor(req.user.id, parseId(req.params.id, 'Doctor not found.'));
  res.status(204).end();
});
