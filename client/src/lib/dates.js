const pad = (number) => String(number).padStart(2, '0');

export function today() {
  const now = new Date();
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

export function isSelectableDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    !Number.isNaN(parsed.getTime()) &&
    parsed.toISOString().startsWith(date) &&
    date >= '1900-01-01' &&
    date <= today()
  );
}

export function shiftDate(date, days) {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

export function formatDate(date, options = { day: 'numeric', month: 'short', year: 'numeric' }) {
  return new Intl.DateTimeFormat('en-GB', { ...options, timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

export const formatLongDate = (date) =>
  formatDate(date, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

export const formatMonth = (date) => formatDate(date, { month: 'long' });

export const formatDay = (date) => formatDate(date, { day: 'numeric', month: 'short' });

export function formatRange(from, to) {
  if (from === to) return formatDate(to);
  const sameMonth = from.slice(0, 7) === to.slice(0, 7);
  return `${sameMonth ? Number(from.slice(8)) : formatDay(from)} to ${formatDate(to)}`;
}

export function listDates(from, to) {
  const dates = [];
  for (let date = from; date <= to; date = shiftDate(date, 1)) dates.push(date);
  return dates;
}

export const startOfMonth = (date) => `${date.slice(0, 7)}-01`;

export function endOfMonth(date) {
  const [year, month] = date.split('-').map(Number);
  return new Date(Date.UTC(year, month, 0)).toISOString().slice(0, 10);
}

export function relativeDay(date) {
  if (date === today()) return 'today';
  if (date === shiftDate(today(), -1)) return 'yesterday';
  return formatDay(date);
}
