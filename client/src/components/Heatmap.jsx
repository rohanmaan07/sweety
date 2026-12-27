import { Fragment } from 'react';
import { formatDay, listDates, today } from '../lib/dates.js';
import { classifyReading, countInTarget, groupByDate, SLOTS } from '../lib/readings.js';
import Icon from './Icon.jsx';

export const HEAT_LEGEND = [
  { tone: 'ok', label: 'In target' },
  { tone: 'above', label: 'Above' },
  { tone: 'high', label: 'High' },
  { tone: 'low', label: 'Low' },
];

export default function Heatmap({ from, to, readings, className = '' }) {
  const dates = listDates(from, to);
  const days = groupByDate(readings);
  const showDay = (date, index) =>
    dates.length <= 7 || index === 0 || Number(date.slice(8)) % 5 === 0;

  return (
    <div
      className={`grid gap-1 ${className}`}
      style={{ gridTemplateColumns: `1.5rem repeat(${dates.length}, minmax(0, 1fr))` }}
      role="img"
      aria-label={`${formatDay(from)} to ${formatDay(to)}: ${readings.length} readings logged, ${countInTarget(readings)} in target.`}
    >
      {SLOTS.map((slot) => (
        <Fragment key={slot.id}>
          <Icon name={slot.icon} className="size-5 self-center text-plum-900/70" />
          {dates.map((date) => {
            const reading = days.get(date)?.[slot.id];
            const name = `${formatDay(date)}, ${slot.label.toLowerCase()}`;
            if (date > today()) return <span key={date} className="heat heat-future" />;
            if (!reading) return <span key={date} className="heat" title={`${name}: not recorded`} />;
            const { label, tone } = classifyReading(reading);
            return (
              <span
                key={date}
                className={`heat heat-${tone}`}
                title={`${name}: ${reading.value} mg/dL, ${label.toLowerCase()}`}
              />
            );
          })}
        </Fragment>
      ))}
      <span />
      {dates.map((date, index) => (
        <span key={date} className="text-center text-xs text-plum-900/70">
          {showDay(date, index) ? Number(date.slice(8)) : ''}
        </span>
      ))}
    </div>
  );
}
