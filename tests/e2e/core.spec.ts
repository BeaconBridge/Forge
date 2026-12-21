import { expect, test, type Page } from '@playwright/test';

/** Synthetic profile only. WebKit here is a simulation and does NOT certify real-iPhone behaviour. */
async function onboard(page: Page, name: string) {
  await page.goto('/');
  await page.getByLabel('Display name').fill(name);
  await page.getByRole('button', { name: 'Create empty profile' }).click();
  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
}

test('TST-26 strength + recreation persist across refresh; draft resumes', async ({ page }) => {
  await onboard(page, 'E2E Pilot');
  await page.getByRole('button', { name: 'Start workout' }).click();
  await page.getByRole('button', { name: 'Empty workout' }).click();
  await page.getByRole('button', { name: '+ Add exercise' }).click();
  await page.getByLabel('Search exercises').fill('bench');
  await page.getByRole('button', { name: /Barbell Bench Press/ }).click();
  await page.getByLabel('Barbell Bench Press set 1 weight in lb').fill('155');
  await page.getByLabel('Barbell Bench Press set 1 reps').fill('8');
  await page.getByRole('button', { name: /set 1 mark complete/ }).click();
  await expect(page.getByText('Saved')).toBeVisible();
  await page.reload();
  await expect(page.getByText('Workout in progress')).toBeVisible();
  await page.getByRole('button', { name: 'Resume' }).click();
  await expect(page.getByLabel('Barbell Bench Press set 1 reps')).toHaveValue('8');
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByLabel('Duration (minutes)').fill('50');
  await page.getByRole('button', { name: 'Save workout' }).click();
  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
  await expect(page.getByText('50m').first()).toBeVisible();
});

test('TST-25 independent contexts do not share data', async ({ browser }) => {
  const a = await (await browser.newContext()).newPage();
  const b = await (await browser.newContext()).newPage();
  await onboard(a, 'Same Name');
  await onboard(b, 'Same Name');
  await a.getByRole('button', { name: '+ Activity' }).click();
  await a.getByLabel('Duration (minutes)').fill('30');
  await a.getByRole('button', { name: 'Save' }).click();
  await expect(a.getByText('30m').first()).toBeVisible();
  await b.reload();
  await expect(b.getByText('Welcome to Forge')).toBeVisible();
});

test('TST-27 works offline once the service worker has cached the shell', async ({ page, context }) => {
  await onboard(page, 'Offline');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.reload(); // let the worker take control
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Calendar' })).toBeVisible();
  await page.getByRole('button', { name: '+ Activity' }).click();
  await page.getByLabel('Duration (minutes)').fill('20');
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('20m').first()).toBeVisible();
  await context.setOffline(false);
});
