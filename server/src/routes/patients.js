import { Router } from 'express';
import { parseId } from '../lib/errors.js';
import { getPatient, listPatients } from '../services/sharing.js';
import { reportsRouter } from './reports.js';

export const patientsRouter = Router();

patientsRouter.param('id', async (req, res, next, id) => {
  req.patient = await getPatient(req.user.id, parseId(id, 'Patient not found.'));
  req.patientId = req.patient.id;
  next();
});

patientsRouter.get('/', async (req, res) => {
  res.json({ patients: await listPatients(req.user.id) });
});

patientsRouter.get('/:id', (req, res) => {
  res.json({ patient: req.patient });
});

patientsRouter.use('/:id/reports', reportsRouter);
