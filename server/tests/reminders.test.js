import { expect, it, vi } from 'vitest';
import { SLOTS } from '../src/lib/validation.js';
import { logReminders } from '../src/services/reminders.js';
import { addReading, loginAs, setupDatabase } from './helpers.js';

setupDatabase();

it('reminds only patients with fewer than 4 readings that day', async () => {
  const complete = await loginAs('complete@example.com');
  for (const slot of SLOTS) await addReading(complete, { slot });
  const partial = await loginAs('partial@example.com');
  await addReading(partial);
  await addReading(partial, { date: '2026-10-14' });
  await loginAs('doctor@example.com', 'DOCTOR');
  const { id } = (await partial.get('/api/auth/me')).body.user;

  const log = vi.spyOn(console, 'log').mockImplementation(() => {});
  expect(await logReminders('2026-10-15')).toBe(1);
  expect(log).toHaveBeenCalledWith(`Reminder: user ${id} has 1 of 4 readings for 2026-10-15.`);
});
