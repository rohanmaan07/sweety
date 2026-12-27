import { Router } from 'express';
import { reportQuerySchema, validate } from '../lib/validation.js';
import { getReport, getTrend } from '../services/reports.js';

export function ownReports(req, res, next) {
  req.patientId = req.user.id;
  next();
}

export const reportsRouter = Router();

for (const type of ['daily', 'month-to-date', 'monthly']) {
  reportsRouter.get(`/${type}`, async (req, res) => {
    const { date } = validate(reportQuerySchema, req.query);
    res.json(await getReport(req.patientId, type, date));
  });
}

reportsRouter.get('/trend', async (req, res) => {
  const { date } = validate(reportQuerySchema, req.query);
  res.json(await getTrend(req.patientId, date));
});
