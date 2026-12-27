import { z } from 'zod';
import { today } from './dates.js';
import { HttpError } from './errors.js';

export const ROLES = ['PATIENT', 'DOCTOR'];
export const SLOTS = ['MORNING', 'AFTER_BREAKFAST', 'AFTER_LUNCH', 'AFTER_DINNER'];

const VALUE_REQUIRED = 'Please enter a glucose value.';
const VALUE_RANGE = 'Value must be between 40 and 600 mg/dl.';
const INVALID_DATE = 'Please choose a valid date.';
const INVALID_EMAIL = 'Please enter a valid email address.';
const MAX_PASSWORD_BYTES = 72;

const isBlank = (value) => value === undefined || value === null || value === '';

const date = z.iso
  .date({ error: INVALID_DATE })
  .refine((value) => value >= '1900-01-01', { error: INVALID_DATE });

const glucoseValue = z.any().superRefine((value, ctx) => {
  if (isBlank(value)) {
    ctx.addIssue({ code: 'custom', message: VALUE_REQUIRED });
  } else if (!Number.isInteger(value) || value < 40 || value > 600) {
    ctx.addIssue({ code: 'custom', message: VALUE_RANGE });
  }
});

const email = z
  .string({ error: INVALID_EMAIL })
  .trim()
  .toLowerCase()
  .max(254, { error: INVALID_EMAIL })
  .pipe(z.email({ error: INVALID_EMAIL }));

export const registerSchema = z.object({
  name: z
    .string({ error: 'Please enter your name.' })
    .trim()
    .min(1, { error: 'Please enter your name.' })
    .max(100, { error: 'Name must be 100 characters or fewer.' })
    .regex(/^\P{Cc}*$/u, { error: 'Name contains invalid characters.' }),
  email,
  password: z
    .string({ error: 'Please enter a password.' })
    .min(8, { error: 'Password must be at least 8 characters.' })
    .refine((value) => Buffer.byteLength(value) <= MAX_PASSWORD_BYTES, {
      error: 'Password is too long.',
    }),
  role: z.enum(ROLES, { error: 'Please choose patient or doctor.' }).default('PATIENT'),
});

export const loginSchema = z.object({
  email,
  password: z
    .string({ error: 'Please enter your password.' })
    .min(1, { error: 'Please enter your password.' }),
});

export const shareSchema = z.object({ email });

export const readingSchema = z.object({
  date: date.refine((value) => value <= today(), {
    error: 'Date cannot be in the future.',
  }),
  slot: z.enum(SLOTS, { error: 'Please choose a valid slot.' }),
  value: glucoseValue,
});

export const readingsQuerySchema = z.object({
  date: date.optional(),
  page: z.coerce
    .number({ error: 'Page must be a positive whole number.' })
    .int({ error: 'Page must be a positive whole number.' })
    .min(1, { error: 'Page must be a positive whole number.' })
    .max(1_000_000, { error: 'Page is too large.' })
    .default(1),
  limit: z.coerce
    .number({ error: 'Limit must be between 1 and 100.' })
    .int({ error: 'Limit must be between 1 and 100.' })
    .min(1, { error: 'Limit must be between 1 and 100.' })
    .max(100, { error: 'Limit must be between 1 and 100.' })
    .default(20),
});

export const reportQuerySchema = z.object({ date });

export function validate(schema, input) {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;

  const fields = {};
  for (const { path, message } of result.error.issues) {
    if (path.length > 0) fields[path[0]] ??= message;
  }
  const [firstMessage = 'Invalid request.'] = Object.values(fields);
  throw new HttpError(400, firstMessage, fields);
}
