import { useRef, useState } from 'react';
import { today } from '../lib/dates.js';
import { classify, isValidValue, SLOTS, targetFor, validateReading } from '../lib/readings.js';
import Icon from './Icon.jsx';
import { Field } from './ui.jsx';

function describeValue({ value, slot }) {
  const text = value.trim();
  if (!slot || !isValidValue(text)) return null;
  const target = targetFor(slot);
  const { label, tone } = classify(Number(text), target);
  const name = slot === 'MORNING' ? 'Fasting' : 'After-meal';
  return { tone, message: `${label}. ${name} target is ${target.min} to ${target.max}.` };
}

export default function ReadingForm({ initial, onSubmit, onCancel, onDelete }) {
  const formRef = useRef(null);
  const [values, setValues] = useState({
    date: initial.date,
    slot: initial.slot ?? '',
    value: initial.value === undefined ? '' : String(initial.value),
  });
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);
  const status = describeValue(values);

  function change(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => ({
      ...current,
      [name]: undefined,
      ...(name === 'value' ? {} : { date: undefined, slot: undefined }),
    }));
    setFormError('');
  }

  async function handleSubmit(event) {
    event.preventDefault();
    if (saving) return;

    const found = validateReading(values);
    setErrors(found);
    setFormError('');
    const firstInvalid = ['value', 'slot', 'date'].find((name) => found[name]);
    if (firstInvalid) {
      formRef.current.querySelector(`[name="${firstInvalid}"]`).focus();
      return;
    }

    setSaving(true);
    try {
      await onSubmit({ ...values, value: Number(values.value) });
    } catch (error) {
      const fields = error.fields ?? {};
      setErrors(fields);
      if (Object.keys(fields).length === 0) setFormError(error.message);
      setSaving(false);
    }
  }

  return (
    <form ref={formRef} onSubmit={handleSubmit} noValidate>
      <label className="label mt-6" htmlFor="reading-value">Glucose value</label>
      <div className={`lcd tone-${status?.tone ?? 'ok'} flex items-baseline justify-center gap-2 px-4 py-5`}>
        <input
          id="reading-value"
          name="value"
          className="num w-44 bg-transparent text-center text-6xl shadow-none outline-none placeholder:text-plum-950/25"
          inputMode="numeric"
          autoComplete="off"
          autoFocus
          placeholder="104"
          value={values.value}
          aria-invalid={Boolean(errors.value)}
          aria-describedby="value-note"
          onChange={(event) => change('value', event.target.value)}
        />
        <span className="font-bold">mg/dL</span>
      </div>
      <p
        id="value-note"
        aria-live="polite"
        className={
          errors.value
            ? 'error'
            : status
              ? `chip mt-3 tone-${status.tone}`
              : 'mt-3 text-base text-plum-900/70'
        }
      >
        {errors.value ?? status?.message ?? 'A whole number from 40 to 600.'}
      </p>

      <fieldset className="mt-6" aria-describedby={errors.slot ? 'slot-error' : undefined}>
        <legend className="label">When did you take it?</legend>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {SLOTS.map((slot) => (
            <label key={slot.id} className="slot">
              <input
                type="radio"
                name="slot"
                className="sr-only"
                value={slot.id}
                checked={values.slot === slot.id}
                onChange={() => change('slot', slot.id)}
              />
              <Icon name={slot.icon} className="size-6" />
              {slot.label}
            </label>
          ))}
        </div>
        {errors.slot && <p className="error" id="slot-error">{errors.slot}</p>}
      </fieldset>

      <div className="mt-6">
        <Field
          id="reading-date"
          name="date"
          label="Date"
          type="date"
          max={today()}
          value={values.date}
          error={errors.date}
          onChange={(event) => change('date', event.target.value)}
        />
      </div>

      <div role="alert">{formError && <p className="error">{formError}</p>}</div>
      <div className="mt-8 flex flex-wrap items-center gap-3 pb-1">
        <button type="submit" className="btn btn-plum" disabled={saving}>
          {saving ? 'Saving…' : 'Save reading'}
        </button>
        <button type="button" className="btn btn-white" onClick={onCancel}>Cancel</button>
        {onDelete && (
          <button type="button" className="text-link ml-auto text-rose-800" disabled={saving} onClick={onDelete}>
            Delete reading
          </button>
        )}
      </div>
    </form>
  );
}
