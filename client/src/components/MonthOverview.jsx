import { endOfMonth, formatMonth, startOfMonth } from '../lib/dates.js';
import { countInTarget, SLOTS } from '../lib/readings.js';
import ErrorNotice from './ErrorNotice.jsx';
import Heatmap, { HEAT_LEGEND } from './Heatmap.jsx';

export default function MonthOverview({ date, trend, report }) {
  const error = trend.error ?? report.error;
  const retry = () => {
    trend.reload();
    report.reload();
  };
  if (error) return <ErrorNotice message={error} onRetry={retry} />;

  const readings = trend.data?.readings ?? [];
  const month = formatMonth(date);
  const slotsSoFar = trend.data ? Number(trend.data.to.slice(8)) * SLOTS.length : 0;

  return (
    <div className="grid gap-6 lg:grid-cols-3">
      <div className="card lg:col-span-2">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="display text-3xl">{month} at a glance</h2>
          <ul className="flex flex-wrap gap-x-4 gap-y-1 text-sm font-semibold text-plum-900/70">
            {HEAT_LEGEND.map(({ tone, label }) => (
              <li key={tone} className="flex items-center gap-1.5">
                <span className={`heat heat-${tone} size-3.5`} />{label}
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-6 overflow-x-auto pb-1">
          <Heatmap
            className="min-w-[36rem]"
            from={startOfMonth(date)}
            to={endOfMonth(date)}
            readings={readings}
          />
        </div>
        <p className="mt-5 text-base text-plum-900/70">
          {trend.data
            ? `One square per reading slot. ${readings.length} of ${slotsSoFar} slots logged.`
            : 'Loading…'}
        </p>
        <p className="mt-1 text-base text-plum-900/70">
          Targets are general adult ranges. Your doctor may give you different ones.
        </p>
      </div>
      <InTarget month={month} readings={readings} average={report.data?.average} />
    </div>
  );
}

function InTarget({ month, readings, average }) {
  const inTarget = countInTarget(readings);
  const percent = readings.length ? Math.round((inTarget / readings.length) * 100) : 0;

  return (
    <div className="card card-sun flex flex-col items-center text-center">
      <h2 className="display text-2xl">In target in {month}</h2>
      <div className="relative mt-4 size-48">
        <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
          <circle cx="60" cy="60" r="50" fill="none" strokeWidth="14" className="stroke-plum-950/15" />
          {percent > 0 && (
            <circle
              cx="60"
              cy="60"
              r="50"
              fill="none"
              strokeWidth="14"
              strokeLinecap={percent === 100 ? 'butt' : 'round'}
              pathLength="100"
              strokeDasharray={`${percent} 100`}
              className="sweep stroke-plum-950"
            />
          )}
        </svg>
        <p className="absolute inset-0 grid place-content-center">
          <span className="num text-4xl">{readings.length ? `${percent}%` : '–'}</span>
          <span className="mt-1 text-sm font-bold">{inTarget} of {readings.length} readings</span>
        </p>
      </div>
      <p className="mt-4 font-semibold">
        {typeof average === 'number' ? `Average ${average.toFixed(1)} mg/dL` : 'No readings yet'}
      </p>
    </div>
  );
}
