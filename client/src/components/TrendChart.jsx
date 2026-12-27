import { useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { formatDate, formatDay, listDates } from '../lib/dates.js';
import { classifyReading, groupByDate, SLOTS, TARGET } from '../lib/readings.js';
import Icon from './Icon.jsx';

const AXIS_TEXT = { fill: '#6a4159', fontSize: 13 };

const MARKERS = {
  circle: <circle cx="6" cy="6" r="5.5" />,
  square: <rect x="1" y="1" width="10" height="10" />,
  triangle: <path d="M6 .5 12 11.5H0Z" />,
  diamond: <path d="M6 0 12 6 6 12 0 6Z" />,
};

function Marker({ slot, className = 'size-3.5' }) {
  return (
    <svg viewBox="0 0 12 12" className={`inline-block ${className}`} fill={slot.color} aria-hidden="true">
      {MARKERS[slot.marker]}
    </svg>
  );
}

const drawPoint = (slot) =>
  function Point({ cx, cy, index, value }) {
    if (value === undefined || value === null) return <g key={index} />;
    return (
      <g key={index} transform={`translate(${cx - 6} ${cy - 6})`} fill={slot.color} stroke="#fff" strokeWidth="1.5">
        {MARKERS[slot.marker]}
      </g>
    );
  };

export default function TrendChart({ from, to, readings, max }) {
  const [hidden, setHidden] = useState([]);
  const byDate = groupByDate(readings);
  const days = listDates(from, to).map((date) => {
    const values = SLOTS.map(({ id }) => [id, byDate.get(date)?.[id]?.value]);
    return { date, ...Object.fromEntries(values) };
  });
  const shown = SLOTS.filter((slot) => !hidden.includes(slot.id));
  const step = max > 300 ? 100 : 50;
  const ticks = Array.from({ length: max / step + 1 }, (_, index) => index * step);

  const toggle = (id) =>
    setHidden(hidden.includes(id) ? hidden.filter((item) => item !== id) : [...hidden, id]);

  return (
    <>
      <div className="mt-4 flex flex-wrap gap-2">
        {SLOTS.map((slot) => (
          <button
            key={slot.id}
            type="button"
            className="legend"
            aria-pressed={!hidden.includes(slot.id)}
            onClick={() => toggle(slot.id)}
          >
            <Marker slot={slot} />{slot.label}
          </button>
        ))}
      </div>
      <div className="mt-4 h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={days} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
            <ReferenceArea
              y1={TARGET.min}
              y2={TARGET.max}
              fill="var(--color-lcd)"
              fillOpacity={1}
              radius={6}
            />
            <CartesianGrid vertical={false} stroke="#45123220" />
            <XAxis dataKey="date" tickFormatter={formatDay} minTickGap={28} tickLine={false} stroke="#45123266" tick={AXIS_TEXT} />
            <YAxis domain={[0, max]} ticks={ticks} width={40} tickLine={false} axisLine={false} tick={AXIS_TEXT} />
            <Tooltip content={<DayTooltip />} />
            {shown.map((slot) => (
              <Line
                key={`${slot.id}-gaps`}
                dataKey={slot.id}
                stroke={slot.color}
                strokeWidth={2}
                strokeDasharray="5 5"
                dot={false}
                activeDot={false}
                connectNulls
                isAnimationActive={false}
              />
            ))}
            {shown.map((slot) => (
              <Line
                key={slot.id}
                dataKey={slot.id}
                stroke={slot.color}
                strokeWidth={2.5}
                dot={drawPoint(slot)}
                activeDot={false}
                isAnimationActive={false}
              />
            ))}
          </LineChart>
        </ResponsiveContainer>
      </div>
      <TrendTable days={byDate} hiddenDays={days.length - byDate.size} />
    </>
  );
}

function DayTooltip({ active, payload, label }) {
  if (!active || !payload?.length) return null;
  const day = payload[0].payload;
  return (
    <div className="rounded-2xl bg-white p-4 text-base shadow-[0_4px_0_var(--color-blush-200)] ring-2 ring-blush-200">
      <p className="font-bold">{formatDate(label)}</p>
      <ul>
        {SLOTS.filter((slot) => day[slot.id] !== undefined).map((slot) => (
          <li key={slot.id} className="flex items-center gap-2">
            <Marker slot={slot} />{slot.label} <b className="ml-auto pl-3">{day[slot.id]}</b>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TrendTable({ days, hiddenDays }) {
  return (
    <details className="group mt-4 border-t-2 border-blush-100 pt-4">
      <summary className="flex list-none items-center gap-2 font-bold [&::-webkit-details-marker]:hidden">
        <Icon name="right" className="size-5 group-open:rotate-90" />Show as a table
      </summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full min-w-[30rem] text-left text-base">
          <thead>
            <tr className="text-sm text-plum-900/70">
              <th scope="col" className="py-2 font-semibold">Day</th>
              {SLOTS.map((slot) => <th key={slot.id} scope="col" className="font-semibold">{slot.label}</th>)}
            </tr>
          </thead>
          <tbody>
            {[...days].reverse().map(([date, slots]) => (
              <tr key={date} className="border-t-2 border-blush-100">
                <th scope="row" className="py-3 font-bold">{formatDay(date)}</th>
                {SLOTS.map(({ id }) => <td key={id}><TableValue reading={slots[id]} /></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {hiddenDays > 0 && (
        <p className="mt-3 text-sm text-plum-900/70">
          {hiddenDays} {hiddenDays === 1 ? 'day' : 'days'} with no readings not shown.
        </p>
      )}
    </details>
  );
}

function TableValue({ reading }) {
  if (!reading) return <span className="text-plum-900/70">None</span>;
  const { label, tone, arrow } = classifyReading(reading);
  return (
    <span className={`chip tone-${tone}`}>
      {reading.value}
      {arrow && <Icon name={arrow} className="size-4" />}
      <span className="sr-only">{label.toLowerCase()}</span>
    </span>
  );
}
