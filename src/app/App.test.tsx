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
});
