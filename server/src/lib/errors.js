export class HttpError extends Error {
  constructor(status, message, fields) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export const isUniqueViolation = (error) => error.code === '23505';

const MAX_ID = 2_147_483_647;

export function parseId(value, notFoundMessage) {
  if (!/^\d+$/.test(value) || Number(value) > MAX_ID) throw new HttpError(404, notFoundMessage);
  return Number(value);
}
