import { formatDate, formatDay, formatRange, shiftDate, today } from '../lib/dates.js';
import { average, classifyReading, groupByDate, SLOTS } from '../lib/readings.js';
import ErrorNotice from './ErrorNotice.jsx';
import Icon from './Icon.jsx';

function buildRows(readings, hasMore) {
  const days = groupByDate(readings);
  const dates = [...days.keys()];
  if (hasMore) dates.pop();
  if (dates[0] !== today()) dates.unshift(today());

  const rows = [];
  dates.forEach((date, index) => {
    if (index > 0) {
      const gapEnd = shiftDate(dates[index - 1], -1);
      const gapStart = shiftDate(date, 1);
      if (gapStart === gapEnd) rows.push({ date: gapStart, slots: {} });
      else if (gapStart < gapEnd) rows.push({ date: gapStart, gapEnd });
    }
    rows.push({ date, slots: days.get(date) ?? {} });
  });
  return rows;
}

export default function Logbook({ logbook, onAdd, onEdit }) {
  const { readings, hasMore, loading, error, reload, loadMore } = logbook;

  return (
    <div className="card">
      <div className="flex flex-wrap items-baseline justify-between gap-3">
        <h2 className="display text-3xl">Logbook</h2>
        <p className="text-base text-plum-900/70">Select a reading to change or delete it.</p>
      </div>
      <div
        className="mt-5 hidden grid-cols-[4rem_1fr_4.5rem] gap-4 pb-2 text-sm font-semibold text-plum-900/70 sm:grid"
        aria-hidden="true"
      >
        <span>Day</span>
        <span className="grid grid-cols-4 gap-2">
          {SLOTS.map((slot) => <span key={slot.id}>{slot.label}</span>)}
        </span>
        <span className="text-right">Average</span>
      </div>

      {!readings && loading && <p className="border-t-2 border-blush-100 py-6">Loading readings…</p>}
      {readings &&
        buildRows(readings, hasMore).map((row) =>
          row.gapEnd ? (
            <p key={row.date} className="border-t-2 border-blush-100 py-4 text-base text-plum-900/70">
              {formatRange(row.date, row.gapEnd)}: no readings
            </p>
          ) : (
            <DayRow key={row.date} {...row} onAdd={onAdd} onEdit={onEdit} />
          ),
        )}

      {error && <div className="my-4"><ErrorNotice message={error} onRetry={reload} /></div>}
      {hasMore && !error && (
        <button type="button" className="btn btn-white mt-2" disabled={loading} onClick={loadMore}>
          {loading ? 'Loading…' : 'Show earlier days'}
        </button>
      )}
    </div>
  );
}

function DayRow({ date, slots, onAdd, onEdit }) {
  const isToday = date === today();
  const logged = Object.values(slots);
  const isThisYear = date.slice(0, 4) === today().slice(0, 4);

  return (
    <div className="grid grid-cols-[4rem_1fr] items-center gap-4 border-t-2 border-blush-100 py-4 sm:grid-cols-[4rem_1fr_4.5rem]">
      <p
        className={`grid size-16 place-content-center rounded-2xl text-center ${isToday ? 'bg-plum-900 text-white' : 'bg-blush-100'}`}
      >
        <span className="num text-2xl">{Number(date.slice(8))}</span>
        <span className="mt-1 text-xs font-bold">
          {isToday
            ? 'Today'
            : formatDate(date, isThisYear ? { month: 'short' } : { month: 'short', year: '2-digit' })}
        </span>
      </p>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        {SLOTS.map((slot) => {
          const reading = slots[slot.id];
          const name = `${slot.label.toLowerCase()}, ${formatDay(date)}`;
          if (!reading) {
            return (
              <button
                key={slot.id}
                type="button"
                className="cell cell-empty"
                aria-label={`Add ${name}`}
                onClick={() => onAdd(slot.id, date)}
              >
                <Icon name={slot.icon} />Add
              </button>
            );
          }
          const { label, tone, arrow } = classifyReading(reading);
          return (
            <button
              key={slot.id}
              type="button"
              className={`cell tone-${tone}`}
              aria-label={`Edit ${reading.value}, ${label.toLowerCase()}, ${name}`}
              onClick={() => onEdit(reading)}
            >
              <Icon name={slot.icon} />
              {reading.value}
              {arrow && <Icon name={arrow} className="ml-auto size-4" />}
            </button>
          );
        })}
      </div>
      <p className="hidden text-right sm:block">
        {logged.length > 0 ? (
          <span className="num text-2xl">{Number(average(logged).toFixed(1))}</span>
        ) : (
          <span className="text-sm font-semibold text-plum-900/70">None</span>
        )}
      </p>
    </div>
  );
}
