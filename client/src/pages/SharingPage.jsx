import { useState } from 'react';
import ErrorNotice from '../components/ErrorNotice.jsx';
import { Avatar, EmptyNote, Field, PageHeader } from '../components/ui.jsx';
import { useAuth } from '../lib/auth.jsx';
import { useApiData } from '../lib/hooks.js';

const STEPS = [
  'Add the email your doctor uses for Sweety.',
  'They log in and find you in their patient list.',
  'They can view your reports. Only you can add or edit readings.',
];

export default function SharingPage() {
  const { request } = useAuth();
  const { data, error, reload } = useApiData('/doctors');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState('');
  const [removeError, setRemoveError] = useState('');
  const [busy, setBusy] = useState(false);

  async function run(action, showError) {
    setBusy(true);
    setEmailError('');
    setRemoveError('');
    try {
      await action();
      reload();
    } catch (failure) {
      showError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (busy) return;
    run(async () => {
      await request('/doctors', { method: 'POST', body: { email } });
      setEmail('');
    }, setEmailError);
  }

  const removeDoctor = (id) =>
    run(() => request(`/doctors/${id}`, { method: 'DELETE' }), setRemoveError);

  return (
    <>
      <PageHeader>
        <h1 className="display text-5xl sm:text-6xl">Share with your doctor</h1>
        <p className="mt-4 max-w-2xl text-xl text-white/80">
          A doctor you add can see your reports, but can’t change your readings. You can remove
          them at any time.
        </p>
      </PageHeader>
      <div className="shell relative -mt-20 grid items-start gap-6 lg:grid-cols-2">
        <section className="card">
          <h2 className="display text-2xl">Add a doctor</h2>
          <form className="mt-4" onSubmit={handleSubmit} noValidate>
            <Field
              id="doctor-email"
              label="Doctor’s email"
              type="email"
              autoComplete="off"
              placeholder="name@clinic.com"
              value={email}
              error={emailError}
              onChange={(event) => {
                setEmail(event.target.value);
                setEmailError('');
              }}
            />
            <button type="submit" className="btn btn-plum mt-4" disabled={busy}>Add doctor</button>
          </form>
          <ol className="mt-8 space-y-4 text-base">
            {STEPS.map((step, index) => (
              <li key={step} className="flex gap-4">
                <span className="num grid size-9 shrink-0 place-items-center rounded-full bg-sun-400 text-lg">
                  {index + 1}
                </span>
                <p className="pt-1.5">{step}</p>
              </li>
            ))}
          </ol>
        </section>
        <section className="card">
          <h2 className="display text-2xl">Who can see your reports</h2>
          <div role="alert">{removeError && <p className="error">{removeError}</p>}</div>
          {error && <div className="mt-4"><ErrorNotice message={error} onRetry={reload} /></div>}
          {!error && !data && <p className="mt-4">Loading doctors…</p>}
          {data?.doctors.length === 0 && (
            <EmptyNote icon="eye" title="No one yet">Only you can see your reports.</EmptyNote>
          )}
          <ul className="mt-4">
            {data?.doctors.map((doctor) => (
              <li key={doctor.id} className="flex items-center gap-4 border-t-2 border-blush-100 py-4">
                <Avatar name={doctor.name} className="size-11 text-base" />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{doctor.name}</p>
                  <p className="truncate text-base text-plum-900/70">{doctor.email}</p>
                </div>
                <button
                  type="button"
                  className="text-link text-base text-rose-800"
                  aria-label={`Remove ${doctor.name}`}
                  disabled={busy}
                  onClick={() => removeDoctor(doctor.id)}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </>
  );
}
