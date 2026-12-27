import { config } from '../config.js';

const formatter = new Intl.DateTimeFormat('sv-SE', {
  timeZone: config.timezone,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

export function today(now = new Date()) {
  return formatter.format(now);
}

function toDateString(year, monthIndex, day) {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

export function shiftDate(date, days) {
  const [year, month, day] = date.split('-').map(Number);
  return toDateString(year, month - 1, day + days);
}

export function getDateRange(type, date) {
  const [year, month] = date.split('-').map(Number);

  switch (type) {
    case 'daily':
      return { from: date, to: date };
    case 'month-to-date':
      return { from: toDateString(year, month - 1, 1), to: date };
    case 'monthly':
      return {
        from: toDateString(year, month - 2, 1),
        to: toDateString(year, month - 1, 0),
      };
    default:
      throw new Error(`Unknown report type: ${type}`);
  }
}
