import { classifyReading, SLOTS, targetFor } from '../lib/readings.js';
import Icon from './Icon.jsx';
import { SlotBadge, StatusChip } from './ui.jsx';

export default function SlotCards({ readings, nextSlot, onAdd, onEdit }) {
  return (
    <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4" aria-busy={!readings}>
      {SLOTS.map((slot) => {
        const reading = readings?.find((item) => item.slot === slot.id);
        const isNext = slot.id === nextSlot;
        const target = targetFor(slot.id);
        return (
          <li key={slot.id}>
            <button
              type="button"
              className={`slotcard ${isNext ? 'is-next' : ''}`}
              disabled={!readings}
              onClick={() => (reading ? onEdit(reading) : onAdd(slot.id))}
            >
              <span className="flex items-center gap-3">
                <SlotBadge slot={slot.id} />
                <span className="leading-tight">
                  <span className="block font-bold">{slot.label}</span>
                  <span className="text-sm text-plum-900/70">{slot.hint}</span>
                </span>
              </span>
              {reading ? (
                <>
                  <span className={`screen lcd tone-${classifyReading(reading).tone}`}>
                    <span>
                      <span className="num text-5xl">{reading.value}</span>{' '}
                      <span className="text-sm font-bold">mg/dL</span>
                    </span>
                  </span>
                  <span className="mt-4 flex flex-wrap items-center justify-between gap-2">
                    <StatusChip value={reading.value} target={target} />
                    <span className="text-sm font-semibold text-plum-900/70">
                      Target {target.min} to {target.max}
                    </span>
                  </span>
                </>
              ) : (
                <>
                  <span className="screen border-[3px] border-dashed border-plum-900/25 font-bold text-plum-900/70">
                    {readings ? 'Not recorded' : 'Loading…'}
                  </span>
                  <span className="mt-4 flex items-center gap-1.5 font-bold">
                    <Icon name="plus" />Add reading
                    {isNext && <span className="chip ml-auto bg-plum-900 text-white">Next</span>}
                  </span>
                </>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
