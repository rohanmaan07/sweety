import cookieParser from 'cookie-parser';
import express from 'express';
import { pool } from './db/pool.js';
import { HttpError } from './lib/errors.js';
import { requireAuth, requireRole } from './middleware/auth.js';
import { authRouter } from './routes/auth.js';
import { doctorsRouter } from './routes/doctors.js';
import { patientsRouter } from './routes/patients.js';
import { readingsRouter } from './routes/readings.js';
import { ownReports, reportsRouter } from './routes/reports.js';

export const app = express();

app.use(express.json());
app.use(cookieParser());
app.use('/api', (req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.get('/api/health', async (req, res) => {
  await pool.query('SELECT 1');
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.use('/api/readings', requireAuth, requireRole('PATIENT'), readingsRouter);
app.use('/api/reports', requireAuth, requireRole('PATIENT'), ownReports, reportsRouter);
app.use('/api/doctors', requireAuth, requireRole('PATIENT'), doctorsRouter);
app.use('/api/patients', requireAuth, requireRole('DOCTOR'), patientsRouter);

app.use((req, res) => {
  res.status(404).json({ error: 'Not found.' });
});

// Express recognises an error handler by its 4 arguments, so keep `next`.
app.use((error, req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof HttpError) {
    return res.status(error.status).json({ error: error.message, fields: error.fields });
  }
  // Errors such as malformed JSON carry their own 4xx status.
  if (error.status >= 400 && error.status < 500) {
    return res.status(error.status).json({ error: 'Invalid request.' });
  }
  console.error(error);
  res.status(500).json({ error: 'Something went wrong. Please try again.' });
});
