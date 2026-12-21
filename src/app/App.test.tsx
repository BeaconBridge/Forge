import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory } from 'fake-indexeddb';
import Dexie from 'dexie';
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { HashRouter } from 'react-router-dom';
import { App } from './App';

beforeEach(() => { Dexie.dependencies.indexedDB = new IDBFactory(); window.location.hash = '#/'; });

function mount() {
  return render(<HashRouter><App /></HashRouter>);
}

describe('app flows (TST-20, TST-22, TST-24, TST-26 – jsdom)', () => {
  it('onboards, logs a recreation, and updates the calendar summary and profile from real data', async () => {
    const u = userEvent.setup();
    mount();
    // Onboarding validation, then profile creation
    await screen.findByRole('heading', { name: 'Create your profile' });
    await u.click(screen.getByRole('button', { name: 'Create empty profile' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/name/i);
    await u.type(screen.getByLabelText('Display name'), 'Test Pilot');
    await u.click(screen.getByRole('button', { name: 'Create empty profile' }));

    // Calendar is the default home with zeroed real metrics (no fake data)
    await screen.findByRole('heading', { name: 'Calendar' });
    const summary = screen.getAllByRole('group').find((g) => g.getAttribute('aria-label')?.startsWith('Summary for'))!;
    expect(within(summary).getAllByText('0').length).toBe(2);
    expect(within(summary).getByText('0m')).toBeInTheDocument();
    expect(screen.getByText('Welcome to Forge')).toBeInTheDocument();

    // Validation on the activity form
    await u.click(screen.getByRole('button', { name: '+ Activity' }));
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText(/Enter minutes between/)).toBeInTheDocument();

    // Save a 90-minute activity
    await u.selectOptions(screen.getByLabelText('Activity'), 'Golf');
    await u.type(screen.getByLabelText('Duration (minutes)'), '90');
    await u.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      const s = screen.getAllByRole('group').find((g) => g.getAttribute('aria-label')?.startsWith('Summary for'))!;
      expect(within(s).getByText('1h 30m')).toBeInTheDocument();
    });
    expect(screen.getByText(/1 session$/)).toBeInTheDocument();

    // Profile shows XP derived from that record: 50 XP, level 1
    await u.click(screen.getByRole('link', { name: /Profile/ }));
    expect(await screen.findByText('50 XP')).toBeInTheDocument();
    expect(screen.getByText('Level 1')).toBeInTheDocument();
    expect(screen.getByText(/You have not exported a backup yet/)).toBeInTheDocument();

    // History lists it and the filter works
    await u.click(screen.getByRole('link', { name: /History/ }));
    expect(await screen.findByText('Golf')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Strength' }));
    expect(await screen.findByText('No strength sessions logged yet.')).toBeInTheDocument();
  });

  it('runs a full workout: start → add exercise → complete set → finish → one saved workout, draft gone', async () => {
    const u = userEvent.setup();
    mount();
    await u.type(await screen.findByLabelText('Display name'), 'Lifter');
    await u.click(screen.getByRole('button', { name: 'Create empty profile' }));
    await screen.findByRole('heading', { name: 'Calendar' });

    await u.click(screen.getByRole('button', { name: 'Start workout' }));
    await u.click(await screen.findByRole('button', { name: 'Empty workout' }));
    await screen.findByText('No exercises yet');
    await u.click(screen.getByRole('button', { name: '+ Add exercise' }));
    await u.type(await screen.findByLabelText('Search exercises'), 'bench');
    await u.click(await screen.findByRole('button', { name: /Barbell Bench Press/ }));

    await u.type(await screen.findByLabelText('Barbell Bench Press set 1 weight in lb'), '155');
    await u.type(screen.getByLabelText('Barbell Bench Press set 1 reps'), '8');
    await u.click(screen.getByRole('button', { name: /Barbell Bench Press set 1 mark complete/ }));
    expect(await screen.findByText('1 completed set')).toBeInTheDocument();

    await u.click(screen.getByRole('button', { name: 'Finish' }));
    const dlg = await screen.findByRole('dialog', { name: 'Finish workout' });
    expect(dlg).toHaveTextContent(/1 completed set will be saved/);
    await u.clear(screen.getByLabelText('Duration (minutes)'));
    await u.type(screen.getByLabelText('Duration (minutes)'), '45');
    await u.click(screen.getByRole('button', { name: 'Save workout' }));

    await screen.findByRole('heading', { name: 'Calendar' });
    await waitFor(() => {
      const s = screen.getAllByRole('group').find((g) => g.getAttribute('aria-label')?.startsWith('Summary for'))!;
      expect(within(s).getByText('45m')).toBeInTheDocument();
    });
    expect(screen.queryByText(/Workout in progress/)).toBeNull();
    await u.click(screen.getByRole('link', { name: /Profile/ }));
    expect(await screen.findByText('80 XP')).toBeInTheDocument();
  });

  it('FRG-001/002 creates a named custom reps-only exercise, logs it, and selects it and Pull-up in Goals', async () => {
    const u = userEvent.setup();
    mount();
    await u.type(await screen.findByLabelText('Display name'), 'Change Pilot');
    await u.click(screen.getByRole('button', { name: 'Create empty profile' }));
    await screen.findByRole('heading', { name: 'Calendar' });
    await u.click(screen.getByRole('button', { name: 'Start workout' }));
    await u.click(await screen.findByRole('button', { name: 'Empty workout' }));
    await u.click(await screen.findByRole('button', { name: '+ Add exercise' }));
    await u.click(screen.getByRole('button', { name: '+ Create custom exercise' }));
    expect(screen.getByRole('button', { name: 'Create & select' })).toBeDisabled();
    await u.click(screen.getByRole('button', { name: 'Cancel' }));
    await u.type(screen.getByLabelText('Search exercises'), 'Ring move');
    await u.click(screen.getByRole('button', { name: /Create custom exercise/ }));
    const name = screen.getByLabelText('Exercise name');
    expect(name).toHaveValue('Ring move');
    await u.clear(name);
    await u.type(name, 'Ring Pull-up');
    await u.selectOptions(screen.getByLabelText('Primary muscle group'), 'back');
    await u.selectOptions(screen.getByLabelText('Logging type'), 'repsOnly');
    await u.click(screen.getByRole('button', { name: 'Create & select' }));
    await u.type(await screen.findByLabelText('Ring Pull-up set 1 reps'), '8');
    await u.click(screen.getByRole('button', { name: /Ring Pull-up set 1 mark complete/ }));
    await screen.findByText('1 completed set');
    await u.click(screen.getByRole('button', { name: 'Finish' }));
    await u.clear(await screen.findByLabelText('Duration (minutes)'));
    await u.type(screen.getByLabelText('Duration (minutes)'), '20');
    await u.click(screen.getByRole('button', { name: 'Save workout' }));
    await screen.findByRole('heading', { name: 'Calendar' });
    await u.click(screen.getByRole('link', { name: /Progress/ }));
    await u.click(await screen.findByRole('button', { name: '+ Goal' }));
    const ex = within(screen.getByRole('dialog', { name: 'New goal' })).getByLabelText('Exercise');
    expect(within(ex).getByRole('option', { name: 'Pull-up' })).toBeInTheDocument();
    await u.selectOptions(ex, within(ex).getByRole('option', { name: 'Ring Pull-up' }));
    await u.type(screen.getByLabelText('Target reps in one set'), '10');
    await u.click(screen.getByRole('button', { name: 'Save goal' }));
    expect(await screen.findByText('8 / 10 reps in one set')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: 'Edit goal Ring Pull-up' }));
    expect(screen.getByLabelText('Target reps in one set')).toHaveValue('10');
    await u.click(screen.getByRole('button', { name: 'Cancel' }));
  });

  it('FRG-003 creates a recurring weekly goal and Calendar and Progress reflect a new activity', async () => {
    const u = userEvent.setup();
    mount();
    await u.type(await screen.findByLabelText('Display name'), 'Weekly Pilot');
    await u.click(screen.getByRole('button', { name: 'Create empty profile' }));
    await screen.findByRole('heading', { name: 'Calendar' });
    await u.click(screen.getByRole('link', { name: /Progress/ }));
    await u.click(await screen.findByRole('button', { name: '+ Goal' }));
    await u.click(screen.getByRole('button', { name: 'Activity' }));
    await u.click(screen.getByRole('button', { name: 'Weekly sessions' }));
    await u.type(screen.getByLabelText('Target sessions per week'), '2');
    await u.click(screen.getByRole('button', { name: 'Save goal' }));
    expect(await screen.findByText('0 / 2 sessions per week')).toBeInTheDocument();
    await u.click(screen.getByRole('link', { name: /Calendar/ }));
    expect(await screen.findByRole('heading', { name: 'Weekly recreation goals' })).toBeInTheDocument();
    expect(screen.getByText('0 / 2 sessions')).toBeInTheDocument();
    await u.click(screen.getByRole('button', { name: '+ Activity' }));
    await u.type(screen.getByLabelText('Duration (minutes)'), '30');
    await u.click(screen.getByRole('button', { name: 'Save' }));
    expect(await screen.findByText('1 / 2 sessions')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'All recreation weekly progress' })).toHaveAttribute('aria-valuenow', '50');
    await u.click(screen.getByRole('button', { name: 'Manage goals' }));
    expect(await screen.findByText('1 / 2 sessions per week')).toBeInTheDocument();
  });
});
