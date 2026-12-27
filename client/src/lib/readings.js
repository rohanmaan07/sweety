import { today } from './dates.js';

export const SLOTS = [
  {
    id: 'MORNING',
    label: 'Morning',
    hint: 'Fasting',
    icon: 'sunrise',
    badge: 'bg-sun-300',
    color: '#0072B2',
    marker: 'circle',
  },
  {
    id: 'AFTER_BREAKFAST',
    label: 'After breakfast',
    hint: '1 to 2 h after eating',
    icon: 'cup',
    badge: 'bg-blush-200',
    color: '#D55E00',
    marker: 'square',
  },
  {
    id: 'AFTER_LUNCH',
    label: 'After lunch',
    hint: '1 to 2 h after eating',
    icon: 'sun',
    badge: 'bg-orange-200',
    color: '#009E73',
    marker: 'triangle',
  },
  {
    id: 'AFTER_DINNER',
    label: 'After dinner',
    hint: '1 to 2 h after eating',
    icon: 'moon',
    badge: 'bg-plum-800 text-white',
    color: '#CC79A7',
    marker: 'diamond',
  },
];

export const slotLabel = (id) => SLOTS.find((slot) => slot.id === id).label;

export const TARGET = { min: 70, max: 180 };
const FASTING_TARGET = { min: 80, max: 130 };
const HIGH = 250;

export const targetFor = (slot) => (slot === 'MORNING' ? FASTING_TARGET : TARGET);

export function classify(value, { min, max } = TARGET) {
  if (value < TARGET.min) return { label: 'Low', tone: 'low', arrow: 'down' };
  if (value < min) return { label: 'Below target', tone: 'low', arrow: 'down' };
  if (value <= max) return { label: 'In target', tone: 'ok' };
  if (value <= HIGH) return { label: 'Above target', tone: 'above', arrow: 'up' };
  return { label: 'High', tone: 'high', arrow: 'up' };
}

export const classifyReading = ({ value, slot }) => classify(value, targetFor(slot));

export const countInTarget = (readings) =>
  readings.filter((reading) => classifyReading(reading).tone === 'ok').length;

export const average = (readings) =>
  readings.reduce((sum, reading) => sum + reading.value, 0) / readings.length;

export function groupByDate(readings) {
  const days = new Map();
  for (const reading of readings) {
    if (!days.has(reading.date)) days.set(reading.date, {});
    days.get(reading.date)[reading.slot] = reading;
  }
  return days;
}

export const isValidValue = (text) =>
  /^\d+$/.test(text) && Number(text) >= 40 && Number(text) <= 600;

export function validateReading({ date, slot, value }) {
  const errors = {};
  const text = value.trim();

  if (!date) errors.date = 'Please choose a valid date.';
  else if (date > today()) errors.date = 'Date cannot be in the future.';

  if (!slot) errors.slot = 'Please choose when you took this reading.';

  if (!text) errors.value = 'Please enter a glucose value.';
  else if (!isValidValue(text)) errors.value = 'Value must be between 40 and 600 mg/dl.';

  return errors;
}
