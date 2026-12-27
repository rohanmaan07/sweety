import { average, classify, SLOTS, targetFor } from '../lib/readings.js';
import { SlotBadge } from './ui.jsx';

const BAR_COLORS = { ok: 'bg-leaf', above: 'bg-orange-400', high: 'bg-drop', low: 'bg-sky-400' };

export default function TimeOfDay({ readings, max }) {
  const slots = SLOTS.map((slot) => {
    const own = readings.filter((reading) => reading.slot === slot.id);
    return { ...slot, count: own.length, mean: own.length ? average(own) : null };
  });
  const logged = slots.filter((slot) => slot.count > 0);
  const highest = logged.reduce((top, slot) => (slot.mean > top.mean ? slot : top), logged[0]);

  return (
    <div className="card">
      <h2 className="display text-2xl">By time of day</h2>
      <p className="mt-1 text-base text-plum-900/70">Average over the same days, mg/dL</p>
      <ul className="mt-5 space-y-4">
        {slots.map((slot) => (
          <li key={slot.id} className="flex items-center gap-3">
            <SlotBadge slot={slot.id} />
            <div className="min-w-0 flex-1">
              <p className="flex items-baseline justify-between font-bold">
                <span>{slot.label}</span>
                {slot.count > 0 ? (
                  <span className="num text-xl">{Math.round(slot.mean)}</span>
                ) : (
                  <span className="text-sm text-plum-900/70">None</span>
                )}
              </p>
              <div className="mt-1.5 h-3 overflow-hidden rounded-full bg-plum-900/10">
                {slot.count > 0 && (
                  <div
                    className={`h-full rounded-full ${BAR_COLORS[classify(slot.mean, targetFor(slot.id)).tone]}`}
                    style={{ width: `${(slot.mean / max) * 100}%` }}
                  />
                )}
              </div>
            </div>
          </li>
        ))}
      </ul>
      {logged.length > 1 && (
        <p className="mt-5 rounded-2xl bg-blush-50 p-4 text-base font-semibold">
          {highest.label} runs highest: {Math.round(highest.mean)} on average, from {highest.count}{' '}
          {highest.count === 1 ? 'reading' : 'readings'}.
        </p>
      )}
    </div>
  );
}
