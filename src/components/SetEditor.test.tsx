import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SetEditor } from './SetEditor';
import type { WorkoutExercise } from '../domain/models/types';

const base: WorkoutExercise[] = [
  { id: 'e1', exerciseId: 'x', nameSnapshot: 'Bench Press', muscleGroupSnapshot: 'chest', loggingTypeSnapshot: 'weighted',
    sets: [{ id: 's1', load: null, reps: null, completed: false }, { id: 's2', load: null, reps: null, completed: false }] },
  { id: 'e2', exerciseId: 'y', nameSnapshot: 'Pull-up', muscleGroupSnapshot: 'back', loggingTypeSnapshot: 'repsOnly',
    sets: [{ id: 's3', load: null, reps: null, completed: false }] },
];

function Harness({ onChange }: { onChange?: (e: WorkoutExercise[]) => void }) {
  const [ex, setEx] = useState(base);
  return <SetEditor structural exercises={ex} unit="lb" nowIso={() => '2026-12-20T00:00:00.000Z'} onAddExercise={() => undefined}
    previous={{ e1: [{ load: { kg: 70.30681735, enteredValue: 155, enteredUnit: 'lb' }, reps: 8 }] }}
    onChange={(n) => { setEx(n); onChange?.(n); }} />;
}

describe('SetEditor (TST-21)', () => {
  it('shows previous performance and an em dash when none', () => {
    render(<Harness />);
    expect(screen.getByLabelText('Previous: 155 × 8')).toBeInTheDocument();
    expect(screen.getAllByLabelText('Previous: none').length).toBeGreaterThan(0);
  });
  it('blocks completion with missing values and keeps inputs', async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getByRole('button', { name: /Bench Press set 1 mark complete/ }));
    expect(screen.getByRole('alert')).toHaveTextContent(/reps/i);
    expect(screen.getByRole('button', { name: /Bench Press set 1 mark complete/ })).toHaveAttribute('aria-pressed', 'false');
  });
  it('completes one row without completing others; reps-only needs no weight', async () => {
    const u = userEvent.setup();
    const spy = vi.fn();
    render(<Harness onChange={spy} />);
    await u.type(screen.getByLabelText('Bench Press set 1 weight in lb'), '155');
    await u.type(screen.getByLabelText('Bench Press set 1 reps'), '8');
    await u.click(screen.getByRole('button', { name: /Bench Press set 1 mark complete/ }));
    expect(screen.getByRole('button', { name: /Bench Press set 1 completed/ })).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: /Bench Press set 2 mark complete/ })).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByLabelText('Pull-up set 1 weight in lb')).toBeNull();
    await u.type(screen.getByLabelText('Pull-up set 1 reps'), '8');
    await u.click(screen.getByRole('button', { name: /Pull-up set 1 mark complete/ }));
    expect(screen.getByRole('button', { name: /Pull-up set 1 completed/ })).toBeInTheDocument();
  });
  it('adds and removes sets and exercises', async () => {
    const u = userEvent.setup();
    render(<Harness />);
    await u.click(screen.getAllByRole('button', { name: '+ Add set' })[0]!);
    expect(screen.getByLabelText('Bench Press set 3 reps')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Remove Pull-up' }));
    expect(screen.queryByText('Pull-up')).toBeNull();
  });
});
