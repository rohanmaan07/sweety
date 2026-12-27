import { beforeEach, describe, expect, it } from 'vitest';
import { addReading, loginAs, setupDatabase } from './helpers.js';

setupDatabase();

const DOCTOR_EMAIL = 'meera@example.com';

let patient;
let doctor;
let patientId;

beforeEach(async () => {
  patient = await loginAs();
  doctor = await loginAs(DOCTOR_EMAIL, 'DOCTOR');
  patientId = (await patient.get('/api/auth/me')).body.user.id;
});

const share = (email = DOCTOR_EMAIL) => patient.post('/api/doctors').send({ email });
const doctorReport = (type = 'daily', id = patientId) =>
  doctor.get(`/api/patients/${id}/reports/${type}?date=2026-10-15`);

describe('sharing with a doctor', () => {
  it('lets the doctor see the reports of a patient who shared them', async () => {
    await addReading(patient, { value: 142 });
    expect((await share(' MEERA@example.com ')).status).toBe(201);

    const { patients } = (await doctor.get('/api/patients')).body;
    expect(patients).toMatchObject([{ id: patientId, name: 'Asha', email: 'asha@example.com' }]);
    expect((await doctorReport()).body).toMatchObject({ highest: 142, count: 1 });
    expect((await doctorReport('month-to-date')).body.count).toBe(1);
    expect((await doctorReport('monthly')).body.count).toBe(0);
    expect((await doctorReport('trend')).body.readings).toHaveLength(1);
  });

  it('summarises each patient with the latest and recent readings', async () => {
    await share();
    const listed = async () => (await doctor.get('/api/patients')).body.patients[0];
    expect(await listed()).toMatchObject({ latest: null, readings: [] });

    await addReading(patient, { date: '2026-09-30', value: 90 });
    expect(await listed()).toMatchObject({ latest: { date: '2026-09-30' }, readings: [] });

    await addReading(patient, { slot: 'AFTER_LUNCH', value: 150 });
    await addReading(patient, { slot: 'MORNING', value: 100 });
    await addReading(patient, { date: '2026-10-01', value: 110 });
    const { latest, readings } = await listed();
    expect(latest).toEqual({ date: '2026-10-15', slot: 'AFTER_LUNCH', value: 150 });
    expect(readings.map((reading) => reading.value)).toEqual([110, 100, 150]);
  });

  it('hides patients who have not shared', async () => {
    expect((await doctor.get('/api/patients')).body.patients).toEqual([]);
    expect((await doctor.get(`/api/patients/${patientId}`)).status).toBe(404);
    expect((await doctorReport()).status).toBe(404);
    expect((await doctorReport('daily', 'abc')).status).toBe(404);
  });

  it('stops as soon as the patient removes the doctor', async () => {
    const { id } = (await share()).body.doctor;
    expect((await doctorReport()).status).toBe(200);
    expect((await patient.delete(`/api/doctors/${id}`)).status).toBe(204);
    expect((await doctorReport()).status).toBe(404);
    expect((await patient.delete(`/api/doctors/${id}`)).status).toBe(404);
  });

  it('lists a doctor once even when added twice', async () => {
    await share();
    await share();
    expect((await patient.get('/api/doctors')).body.doctors).toHaveLength(1);
  });

  it.each(['nobody@example.com', 'asha@example.com'])(
    'rejects %s, which is not a doctor account',
    async (email) => {
      const res = await share(email);
      expect(res.status).toBe(404);
      expect(res.body.fields.email).toBe('No doctor account uses this email.');
    },
  );
});

describe('roles', () => {
  it('keeps doctors out of patient routes', async () => {
    expect((await addReading(doctor)).status).toBe(403);
    expect((await doctor.get('/api/reports/daily?date=2026-10-15')).status).toBe(403);
    expect((await doctor.post('/api/doctors').send({ email: DOCTOR_EMAIL })).status).toBe(403);
  });

  it('keeps patients out of doctor routes', async () => {
    expect((await patient.get('/api/patients')).status).toBe(403);
    expect((await patient.get(`/api/patients/${patientId}/reports/daily`)).status).toBe(403);
  });
});
