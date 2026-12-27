import { classify, SLOTS } from '../lib/readings.js';
import Icon, { DropIcon } from './Icon.jsx';

export function Logo({ className = 'text-2xl' }) {
  return (
    <span className={`display flex items-center gap-2 text-blush-300 ${className}`}>
      <DropIcon />Sweety
    </span>
  );
}

export function Avatar({ name, className = 'size-10 text-base' }) {
  const words = name.trim().split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : '']
    .map((word) => [...word][0] ?? '')
    .join('')
    .toUpperCase();
  return (
    <span
      className={`grid shrink-0 place-items-center rounded-full bg-blush-300 font-bold text-plum-950 ${className}`}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function SlotBadge({ slot }) {
  const { icon, badge } = SLOTS.find(({ id }) => id === slot);
  return <span className={`badge ${badge}`}><Icon name={icon} className="size-6" /></span>;
}

export function StatusChip({ value, target, className = '' }) {
  const { label, tone, arrow } = classify(value, target);
  return (
    <span className={`chip tone-${tone} ${className}`}>
      {arrow && <Icon name={arrow} className="size-4" />}
      {label}
    </span>
  );
}

export function PageHeader({ children }) {
  return (
    <div className="bg-plum-900 text-white">
      <div className="shell pb-28 pt-10">{children}</div>
    </div>
  );
}

export function EmptyNote({ icon, title, children }) {
  return (
    <div className="mt-4 rounded-2xl border-2 border-dashed border-blush-200 p-8 text-center">
      <span className="badge mx-auto bg-blush-100"><Icon name={icon} className="size-6" /></span>
      <p className="mt-4 font-bold">{title}</p>
      <p className="text-base text-plum-900/70">{children}</p>
    </div>
  );
}

export function Field({ id, label, error, hint, action, ...inputProps }) {
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between">
        <label className="font-bold" htmlFor={id}>{label}</label>
        {action}
      </div>
      <input
        id={id}
        className={`field ${error ? 'border-rose-800' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={describedBy}
        {...inputProps}
      />
      {error && <p className="error" id={`${id}-error`}>{error}</p>}
      {!error && hint && <p className="mt-2 text-base text-plum-900/70" id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}
