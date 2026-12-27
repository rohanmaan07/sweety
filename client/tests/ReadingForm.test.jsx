import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';
import ReadingForm from '../src/components/ReadingForm.jsx';
import { ApiError } from '../src/lib/api.js';
import { shiftDate, today } from '../src/lib/dates.js';

function setup({ initial = { date: today() }, onSubmit = vi.fn().mockResolvedValue() } = {}) {
  const onCancel = vi.fn();
  render(<ReadingForm initial={initial} onSubmit={onSubmit} onCancel={onCancel} />);
  return { user: userEvent.setup(), onSubmit, onCancel };
}

const valueInput = () => screen.getByLabelText('Glucose value');
const saveButton = () => screen.getByRole('button', { name: 'Save reading' });

it('submits a valid reading with the value as a number', async () => {
  const { user, onSubmit } = setup();
  await user.type(valueInput(), '142');
  await user.click(screen.getByLabelText('After lunch'));
  await user.click(saveButton());
  expect(onSubmit).toHaveBeenCalledExactlyOnceWith({
    date: today(),
    slot: 'AFTER_LUNCH',
    value: 142,
  });
});

it('asks for the value and the slot when they are missing', async () => {
  const { user, onSubmit } = setup();
  await user.click(saveButton());
  expect(screen.getByText('Please enter a glucose value.')).toBeInTheDocument();
  expect(screen.getByText('Please choose when you took this reading.')).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

it.each(['39', '601', '100.5', 'abc'])('rejects the value %s', async (value) => {
  const { user, onSubmit } = setup({ initial: { date: today(), slot: 'MORNING' } });
  await user.type(valueInput(), value);
  await user.click(saveButton());
  expect(valueInput()).toHaveAccessibleDescription('Value must be between 40 and 600 mg/dl.');
  expect(valueInput()).toHaveFocus();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('shows how the value compares with the target for the slot', async () => {
  const { user } = setup({ initial: { date: today(), slot: 'MORNING' } });
  await user.type(valueInput(), '150');
  expect(valueInput()).toHaveAccessibleDescription('Above target. Fasting target is 80 to 130.');
  await user.click(screen.getByLabelText('After lunch'));
  expect(valueInput()).toHaveAccessibleDescription('In target. After-meal target is 70 to 180.');
});

it('rejects a future date', async () => {
  const { user, onSubmit } = setup({ initial: { date: today(), slot: 'MORNING' } });
  await user.type(valueInput(), '100');
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: shiftDate(today(), 1) } });
  await user.click(saveButton());
  expect(screen.getByText('Date cannot be in the future.')).toBeInTheDocument();
  expect(onSubmit).not.toHaveBeenCalled();
});

it('shows the server error beside its field and keeps what was typed', async () => {
  const message = 'You already have an After lunch reading for this date.';
  const onSubmit = vi.fn().mockRejectedValue(new ApiError(409, message, { slot: message }));
  const { user } = setup({ initial: { date: today(), slot: 'AFTER_LUNCH' }, onSubmit });
  await user.type(valueInput(), '142');
  await user.click(saveButton());
  expect(await screen.findByText(message)).toBeInTheDocument();
  expect(valueInput()).toHaveValue('142');
  expect(saveButton()).toBeEnabled();
});

it('shows errors that do not belong to a field', async () => {
  const onSubmit = vi.fn().mockRejectedValue(new ApiError(0, 'Could not reach the server.'));
  const { user } = setup({ initial: { date: today(), slot: 'MORNING' }, onSubmit });
  await user.type(valueInput(), '100');
  await user.click(saveButton());
  expect(await screen.findByRole('alert')).toHaveTextContent('Could not reach the server.');
});

it('cannot be submitted twice while saving', async () => {
  const onSubmit = vi.fn(() => new Promise(() => {}));
  const { user } = setup({ initial: { date: today(), slot: 'MORNING' }, onSubmit });
  await user.type(valueInput(), '100{Enter}{Enter}');
  expect(screen.getByRole('button', { name: 'Saving…' })).toBeDisabled();
  expect(onSubmit).toHaveBeenCalledOnce();
});

it('starts with the current values when editing', () => {
  setup({ initial: { id: 1, date: '2026-10-15', slot: 'AFTER_DINNER', value: 131 } });
  expect(valueInput()).toHaveValue('131');
  expect(screen.getByLabelText('After dinner')).toBeChecked();
  expect(screen.getByLabelText('Date')).toHaveValue('2026-10-15');
});
