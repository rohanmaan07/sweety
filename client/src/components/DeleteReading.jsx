import { useState } from 'react';
import { formatDate } from '../lib/dates.js';
import { slotLabel } from '../lib/readings.js';

export default function DeleteReading({ reading, onConfirm, onCancel }) {
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState('');

  async function handleDelete() {
    setDeleting(true);
    setError('');
    try {
      await onConfirm();
    } catch (failure) {
      setError(failure.message);
      setDeleting(false);
    }
  }

  return (
    <>
      <p className="mt-4">
        {slotLabel(reading.slot)}, {formatDate(reading.date)}: <strong>{reading.value} mg/dL</strong>.
        You can’t undo this.
      </p>
      <div role="alert">{error && <p className="error">{error}</p>}</div>
      <div className="mt-8 flex flex-wrap gap-3 pb-1">
        <button type="button" className="btn btn-plum" disabled={deleting} onClick={handleDelete}>
          {deleting ? 'Deleting…' : 'Delete reading'}
        </button>
        <button type="button" className="btn btn-white" onClick={onCancel}>Keep it</button>
      </div>
    </>
  );
}
