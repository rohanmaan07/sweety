import { useEffect, useState } from 'react';
import DatePicker from '../components/DatePicker.jsx';
import DeleteReading from '../components/DeleteReading.jsx';
import ErrorNotice from '../components/ErrorNotice.jsx';
import Icon from '../components/Icon.jsx';
import Logbook from '../components/Logbook.jsx';
import Meter from '../components/Meter.jsx';
import Modal from '../components/Modal.jsx';
import MonthOverview from '../components/MonthOverview.jsx';
import ReadingForm from '../components/ReadingForm.jsx';
import SlotCards from '../components/SlotCards.jsx';
import { useAuth } from '../lib/auth.jsx';
import { endOfMonth, formatDate, formatLongDate, relativeDay, today } from '../lib/dates.js';
import { useApiData, useReadingPages, useSelectedDate } from '../lib/hooks.js';
import { classifyReading, SLOTS, slotLabel } from '../lib/readings.js';

const COUNT_WORDS = ['No', 'One', 'Two', 'Three', 'Four'];
const TOAST_MS = 2800;

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  return hour < 17 ? 'Good afternoon' : 'Good evening';
}

function progressText(count, nextSlot, isToday) {
  if (count === SLOTS.length) return 'All four readings are in. Nicely done.';
  const missing = slotLabel(nextSlot);
  if (!isToday) return `${count} of 4 readings logged. ${missing} is missing.`;
  if (count === 0) return `No readings yet today. ${missing} is first.`;
  const left = COUNT_WORDS[SLOTS.length - count].toLowerCase();
  return `${COUNT_WORDS[count]} ${count === 1 ? 'reading' : 'readings'} down, ${left} to go. ${missing} is next.`;
}

function findLatest(readings) {
  return readings?.filter((reading) => reading.date === readings[0].date).at(-1);
}

export default function ReadingsPage() {
  const { user, request } = useAuth();
  const [date, setDate] = useSelectedDate();
  const [modal, setModal] = useState(null);
  const [toast, setToast] = useState('');

  const isToday = date === today();
  const monthEnd = endOfMonth(date) < today() ? endOfMonth(date) : today();
  const day = useApiData(`/readings?date=${date}`);
  const trend = useApiData(`/reports/trend?date=${monthEnd}`);
  const month = useApiData(`/reports/month-to-date?date=${monthEnd}`);
  const logbook = useReadingPages();

  const readings = day.data?.readings;
  const nextSlot = readings && SLOTS.find(({ id }) => !readings.some((r) => r.slot === id))?.id;
  const latest = findLatest(logbook.readings);

  useEffect(() => {
    if (!toast) return undefined;
    const timer = setTimeout(() => setToast(''), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  const closeModal = () => setModal(null);
  const addReading = (slot, onDate = date) =>
    setModal({ type: 'form', reading: { date: onDate, slot } });
  const editReading = (reading) => setModal({ type: 'form', reading });

  function finish(message) {
    closeModal();
    setToast(message);
    for (const source of [day, trend, month, logbook]) source.reload();
  }

  async function saveReading(values) {
    const { id } = modal.reading;
    await request(id ? `/readings/${id}` : '/readings', {
      method: id ? 'PUT' : 'POST',
      body: values,
    });
    finish('Reading saved.');
  }

  async function deleteReading() {
    await request(`/readings/${modal.reading.id}`, { method: 'DELETE' });
    finish('Reading deleted.');
  }

  return (
    <>
      <section className="bg-plum-900 text-white">
        <div className="shell grid items-center gap-10 pb-32 pt-10 lg:grid-cols-[1fr_auto]">
          <div>
            <p className="font-semibold text-blush-300">{formatLongDate(date)}</p>
            <h1 className="display mt-2 text-5xl wrap-anywhere sm:text-6xl">
              {isToday
                ? `${greeting()}, ${user.name.split(/\s+/)[0]}.`
                : `${formatDate(date, { weekday: 'long' })}’s readings`}
            </h1>
            <p className="mt-4 min-h-7 text-xl text-white/80">
              {readings && progressText(readings.length, nextSlot, isToday)}
            </p>
            <div
              className="mt-6 flex items-center gap-2"
              role="img"
              aria-label={`${readings?.length ?? 0} of 4 readings logged`}
            >
              {SLOTS.map((slot, index) => (
                <span
                  key={slot.id}
                  className={`h-3 w-12 rounded-full ${index < (readings?.length ?? 0) ? 'bg-sun-400' : 'bg-white/20'}`}
                />
              ))}
            </div>
            <div className="mt-8 flex flex-wrap items-center gap-4">
              <button type="button" className="btn btn-sun text-xl" onClick={() => addReading(nextSlot)}>
                <Icon name="plus" className="size-6" />Add reading
              </button>
              <DatePicker value={date} onChange={setDate} />
            </div>
          </div>
          <div className="hidden lg:block">
            <Meter value={latest?.value ?? null} tone={latest ? classifyReading(latest).tone : 'ok'} />
            <p className="relative mt-8 text-center text-base font-semibold text-blush-300">
              {latest
                ? `Latest: ${relativeDay(latest.date)}, ${slotLabel(latest.slot).toLowerCase()}`
                : 'Your latest reading shows here'}
            </p>
          </div>
        </div>
      </section>

      <section className="shell relative -mt-20" aria-label="Readings for this day">
        {day.error ? (
          <ErrorNotice message={day.error} onRetry={day.reload} />
        ) : (
          <SlotCards
            readings={readings}
            nextSlot={isToday ? nextSlot : undefined}
            onAdd={addReading}
            onEdit={editReading}
          />
        )}
      </section>
      <section className="shell mt-10">
        <MonthOverview date={date} trend={trend} report={month} />
      </section>
      <section className="shell mt-10">
        <Logbook logbook={logbook} onAdd={addReading} onEdit={editReading} />
      </section>

      <p
        role="status"
        className={`pointer-events-none fixed bottom-8 left-1/2 z-10 -translate-x-1/2 rounded-2xl bg-plum-950 px-5 py-3 text-base font-semibold text-white transition-opacity ${toast ? 'opacity-100' : 'opacity-0'}`}
      >
        {toast}
      </p>

      {modal?.type === 'form' && (
        <Modal title={modal.reading.id ? 'Edit reading' : 'Add a reading'} onClose={closeModal}>
          <ReadingForm
            initial={modal.reading}
            onSubmit={saveReading}
            onCancel={closeModal}
            onDelete={
              modal.reading.id ? () => setModal({ type: 'delete', reading: modal.reading }) : undefined
            }
          />
        </Modal>
      )}
      {modal?.type === 'delete' && (
        <Modal key="delete" title="Delete this reading?" onClose={closeModal}>
          <DeleteReading reading={modal.reading} onConfirm={deleteReading} onCancel={closeModal} />
        </Modal>
      )}
    </>
  );
}
