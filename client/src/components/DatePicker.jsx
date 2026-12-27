import { useState } from 'react';
import { isSelectableDate, shiftDate, today } from '../lib/dates.js';
import Icon from './Icon.jsx';

export default function DatePicker({ value, onChange }) {
  const [draft, setDraft] = useState(value);
  const [previousValue, setPreviousValue] = useState(value);

  if (value !== previousValue) {
    setPreviousValue(value);
    setDraft(value);
  }

  function handleChange(event) {
    const next = event.target.value;
    setDraft(next);
    if (isSelectableDate(next)) onChange(next);
  }

  return (
    <div className="flex items-center rounded-2xl bg-plum-950/50 p-1">
      <button
        type="button"
        className="icon-btn"
        aria-label="Previous day"
        onClick={() => onChange(shiftDate(value, -1))}
      >
        <Icon name="left" />
      </button>
      <input
        type="date"
        className="bg-transparent px-1 py-2 text-base font-semibold tabular-nums scheme-dark"
        aria-label="Selected date"
        value={draft}
        min="1900-01-01"
        max={today()}
        onChange={handleChange}
        onBlur={() => setDraft(value)}
      />
      <button
        type="button"
        className="icon-btn"
        aria-label="Next day"
        disabled={value >= today()}
        onClick={() => onChange(shiftDate(value, 1))}
      >
        <Icon name="right" />
      </button>
    </div>
  );
}
