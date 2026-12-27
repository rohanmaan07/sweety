import { formatRange } from '../lib/dates.js';
import { classifyReading, slotLabel } from '../lib/readings.js';
import ErrorNotice from './ErrorNotice.jsx';
import Gauge from './Gauge.jsx';
import Icon from './Icon.jsx';

export default function ReportCard({ title, empty, look, caption, showRange, chip, report, max }) {
  const { data, error, reload } = report;

  if (error) return <ErrorNotice message={error} onRetry={reload} />;
  if (!data) {
    return (
      <article className={`card min-h-96 ${look}`}>
        <h2 className="display text-2xl">{title}</h2>
        <p className="mt-2 text-base">Loading…</p>
      </article>
    );
  }

  const period = formatRange(data.from, data.to);
  if (data.count === 0) {
    return (
      <article className="card grid min-h-80 place-content-center justify-items-center border-dashed bg-blush-100 text-center shadow-none [--edge:var(--color-blush-400)]">
        <span className="badge bg-white"><Icon name="calendar" className="size-6" /></span>
        <h2 className="display mt-4 text-2xl">{title}</h2>
        <p className="text-base">{period}</p>
        <p className="mt-2 text-base text-plum-900/70">{empty}</p>
      </article>
    );
  }

  return (
    <article className={`card ${look}`}>
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
        <div>
          <h2 className="display text-2xl">{title}</h2>
          <p className="text-base">{period}</p>
        </div>
        {chip}
      </div>
      <Gauge {...data} max={max} showRange={showRange} />
      <p className="mt-1 text-center text-sm font-semibold">{caption}</p>
      <dl className="stats">
        <div><dt>Highest</dt><dd>{data.highest}</dd></div>
        <div><dt>Lowest</dt><dd>{data.lowest}</dd></div>
        <div><dt>Readings</dt><dd>{data.count}</dd></div>
      </dl>
      {data.readings && (
        <ul className="mt-4 space-y-2">
          {data.readings.map((reading) => {
            const { label, tone, arrow } = classifyReading(reading);
            return (
              <li key={reading.id} className="flex items-center justify-between text-base font-semibold">
                {slotLabel(reading.slot)}
                <span className={`chip tone-${tone}`}>
                  {reading.value}
                  {arrow && <Icon name={arrow} className="size-4" />}
                  <span className="sr-only">{label.toLowerCase()}</span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </article>
  );
}
