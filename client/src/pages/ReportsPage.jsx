import { lazy, Suspense } from 'react';
import DatePicker from '../components/DatePicker.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import ReportCard from '../components/ReportCard.jsx';
import TimeOfDay from '../components/TimeOfDay.jsx';
import { PageHeader, StatusChip } from '../components/ui.jsx';
import { formatLongDate, formatRange } from '../lib/dates.js';
import { useApiData, useSelectedDate } from '../lib/hooks.js';
import { countInTarget, TARGET } from '../lib/readings.js';

const TrendChart = lazy(() => import('../components/TrendChart.jsx'));

export default function ReportsPage({ basePath = '/reports', title = 'Reports', backLink }) {
  const [date, setDate] = useSelectedDate();
  const daily = useApiData(`${basePath}/daily?date=${date}`);
  const monthToDate = useApiData(`${basePath}/month-to-date?date=${date}`);
  const monthly = useApiData(`${basePath}/monthly?date=${date}`);
  const trend = useApiData(`${basePath}/trend?date=${date}`);

  const highest = Math.max(
    ...[daily, monthToDate, monthly].map(({ data }) => data?.highest ?? 0),
  );
  const max = highest > 400 ? 600 : 400;
  const readings = trend.data?.readings ?? [];
  const highestThisMonth = Math.max(200, ...readings.map((reading) => reading.value));
  const chartMax = Math.ceil(highestThisMonth / 100) * 100;
  const averageChip = ({ data }) => data?.count > 0 && <StatusChip value={data.average} />;

  return (
    <>
      <PageHeader>
        {backLink}
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <p className="font-semibold text-blush-300">{formatLongDate(date)}</p>
            <h1 className="display mt-2 text-5xl wrap-anywhere sm:text-6xl">{title}</h1>
          </div>
          <DatePicker value={date} onChange={setDate} />
        </div>
      </PageHeader>

      <section className="shell relative -mt-20 grid items-start gap-6 lg:grid-cols-3">
        <ReportCard
          title="Daily"
          look="card-sun"
          empty="No readings on this date."
          caption={`White band is the ${TARGET.min} to ${TARGET.max} target.`}
          chip={averageChip(daily)}
          report={daily}
          max={max}
        />
        <ReportCard
          title="Month to date"
          look="card-blush"
          empty="No readings this month up to this date."
          caption="Dark line shows the lowest to highest."
          showRange
          chip={
            readings.length > 0 && (
              <span className="chip bg-white">{countInTarget(readings)} of {readings.length} in target</span>
            )
          }
          report={monthToDate}
          max={max}
        />
        <ReportCard
          title="Previous month"
          look="card-plain"
          empty="Nothing was logged in the previous month, so there is nothing to compare yet."
          caption="Dark line shows the lowest to highest."
          showRange
          chip={averageChip(monthly)}
          report={monthly}
          max={max}
        />
      </section>

      <section className="shell mt-6 grid items-start gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <h2 className="display text-3xl">Readings over the month</h2>
          {trend.error && <div className="mt-4"><ErrorNotice message={trend.error} onRetry={trend.reload} /></div>}
          {!trend.error && !trend.data && <p className="mt-2">Loading…</p>}
          {trend.data && readings.length === 0 && (
            <p className="mt-2 text-plum-900/70">No readings to plot for this month yet.</p>
          )}
          {readings.length > 0 && (
            <>
              <p className="mt-1 text-base text-plum-900/70">
                {formatRange(trend.data.from, trend.data.to)}, in mg/dL. The green band is the{' '}
                {TARGET.min} to {TARGET.max} target. Dashed lines bridge days with no reading.
              </p>
              <Suspense fallback={<p className="mt-4">Loading chart…</p>}>
                <TrendChart {...trend.data} max={chartMax} />
              </Suspense>
            </>
          )}
        </div>
        <TimeOfDay readings={readings} max={chartMax} />
      </section>
    </>
  );
}
