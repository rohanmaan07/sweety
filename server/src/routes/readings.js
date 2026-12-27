import { Router } from 'express';
import { parseId } from '../lib/errors.js';
import { readingSchema, readingsQuerySchema, validate } from '../lib/validation.js';
import {
  createReading,
  deleteReading,
  getReading,
  listReadings,
  updateReading,
} from '../services/readings.js';

export const readingsRouter = Router();

readingsRouter.param('id', (req, res, next, id) => {
  req.readingId = parseId(id, 'Reading not found.');
  next();
});

readingsRouter.get('/', async (req, res) => {
  res.json(await listReadings(req.user.id, validate(readingsQuerySchema, req.query)));
});

readingsRouter.get('/:id', async (req, res) => {
  res.json({ reading: await getReading(req.user.id, req.readingId) });
});

readingsRouter.post('/', async (req, res) => {
  const reading = await createReading(req.user.id, validate(readingSchema, req.body));
  res.status(201).json({ reading });
});

readingsRouter.put('/:id', async (req, res) => {
  const changes = validate(readingSchema, req.body);
  res.json({ reading: await updateReading(req.user.id, req.readingId, changes) });
});

readingsRouter.delete('/:id', async (req, res) => {
  await deleteReading(req.user.id, req.readingId);
  res.status(204).end();
});
