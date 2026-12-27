import { useState } from 'react';
import { Link } from 'react-router';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Heatmap from '../components/Heatmap.jsx';
import Icon from '../components/Icon.jsx';
import { Avatar, EmptyNote, PageHeader } from '../components/ui.jsx';
import { relativeDay, shiftDate, startOfMonth, today } from '../lib/dates.js';
import { useApiData } from '../lib/hooks.js';
import { average, classifyReading, countInTarget, slotLabel } from '../lib/readings.js';

export default function PatientsPage() {
  const { data, error, reload } = useApiData('/patients');
  const [search, setSearch] = useState('');

  const query = search.trim().toLowerCase();
  const patients = data?.patients.filter(({ name, email }) =>
    `${name} ${email}`.toLowerCase().includes(query),
  );

  return (
    <>
      <PageHeader>
        <h1 className="display text-5xl sm:text-6xl">Your patients</h1>
        <p className="mt-4 max-w-2xl text-xl text-white/80">
          Patients appear here once they add your email on their Sharing page.
        </p>
        <label className="mt-6 flex max-w-md items-center gap-3 rounded-2xl bg-white px-4 text-plum-950">
          <Icon name="search" className="size-5 text-plum-900/60" />
          <span className="sr-only">Search patients</span>
          <input
            type="search"
            placeholder="Search by name or email"
            className="w-full bg-transparent py-3 text-base shadow-none outline-none placeholder:text-plum-900/60"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </label>
      </PageHeader>
      <section className="shell relative -mt-20">
        {error && <ErrorNotice message={error} onRetry={reload} />}
        {!error && !data && <p className="card">Loading patients…</p>}
        {patients?.length === 0 && (
          <div className="card">
            {query ? (
              <EmptyNote icon="search" title="No match">No patient has that name or email.</EmptyNote>
            ) : (
              <EmptyNote icon="eye" title="No patients yet">
                No patient has shared their reports with you yet.
              </EmptyNote>
            )}
          </div>
        )}
        <div className="grid gap-6 lg:grid-cols-2">
          {patients?.map((patient) => <PatientCard key={patient.id} {...patient} />)}
        </div>
      </section>
    </>
  );
}

function PatientCard({ id, name, email, latest, readings }) {
  const weekStart = shiftDate(today(), -6);
  const thisWeek = readings.filter((reading) => reading.date >= weekStart);
  const thisMonth = readings.filter((reading) => reading.date >= startOfMonth(today()));
  const status = latest && classifyReading(latest);

  return (
    <article className="card">
      <div className="flex flex-wrap items-center gap-4">
        <Avatar name={name} className="size-14 text-xl" />
        <div className="min-w-0 flex-1">
          <h2 className="display truncate text-2xl">{name}</h2>
          <p className="truncate text-base text-plum-900/70">{email}</p>
        </div>
        {status && (
          <span className={`chip tone-${status.tone}`}>Latest: {status.label.toLowerCase()}</span>
        )}
      </div>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl bg-blush-50 p-4">
          <p className="text-sm font-semibold text-plum-900/70">
            {latest
              ? `Latest reading, ${relativeDay(latest.date)}, ${slotLabel(latest.slot).toLowerCase()}`
              : 'Latest reading'}
          </p>
          <p className="mt-3 flex items-baseline gap-2">
            <span className="num text-5xl">{latest?.value ?? '–'}</span>
            <span className="text-sm font-bold">mg/dL</span>
          </p>
        </div>
        <div className="rounded-2xl bg-blush-50 p-4">
          <p className="text-sm font-semibold text-plum-900/70">Last 7 days</p>
          <Heatmap className="mt-3" from={weekStart} to={today()} readings={thisWeek} />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 pb-1">
        <p className="text-base">
          {thisMonth.length > 0 ? (
            <>
              <b>{countInTarget(thisMonth)} of {thisMonth.length}</b> in target this month, average{' '}
              {average(thisMonth).toFixed(1)}
            </>
          ) : (
            'No readings this month'
          )}
        </p>
        <Link to={`/patients/${id}`} className="btn btn-plum" aria-label={`View reports of ${name}`}>
          View reports
        </Link>
      </div>
    </article>
  );
}
