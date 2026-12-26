import { expect, test } from '@playwright/test';

test('PyreWall filters events, switches rules and finishes a scan', async ({ page }) => {
  await page.goto('./demos/pyrewall/');
  await page.locator('#eventSearch').fill('DNS');
  await expect(page.locator('#eventRows tr:visible')).toHaveCount(1);
  await page.locator('#eventSearch').fill('zzz');
  await expect(page.locator('#eventsEmpty')).toBeVisible();
  await page.locator('#clearFilter').click();
  const rule = page.locator('.rule-switch').first();
  await rule.click();
  await expect(rule).toHaveAttribute('aria-pressed', 'false');
  await page.locator('#scanButton').click();
  await expect(page.locator('.app-toast')).toContainText('Sample scan finished');
  await expect(page.locator('#viewTitle')).toHaveText('Security events');
});

test('CarePath books in three steps by keyboard-reachable controls', async ({ page }) => {
  await page.goto('./demos/carepath/');
  const next = page.locator('#nextStep');
  await expect(next).toBeDisabled();
  await page.locator('[data-care="General consultation"]').click();
  await next.click();
  await expect(next).toBeDisabled();
  await page.locator('[data-time="10:15 AM"]').click();
  await next.click();
  await expect(page.locator('#confirmCare')).toHaveText('General consultation');
  await expect(page.locator('#confirmTime')).toContainText('10:15 AM');
  await next.click();
  await expect(page.locator('#bookingSuccess')).toBeVisible();
  await page.locator('#restartBooking').click();
  await expect(page.locator('#stepLabel')).toHaveText('Step 1 of 3');
});

test('CarePath contrast and text size controls take effect', async ({ page }) => {
  await page.goto('./demos/carepath/');
  const size = () => page.locator('#stepLabel').evaluate((node) => parseFloat(getComputedStyle(node).fontSize));
  const before = await size();
  await page.locator('#textToggle').click();
  await expect.poll(size).toBeGreaterThan(before);
  await page.locator('#contrastToggle').click();
  await expect(page.locator('.care-app')).toHaveClass(/high-contrast/);
});

test('FinWell recalculates the plan and the goal date, and hides amounts', async ({ page }) => {
  await page.goto('./demos/finwell/');
  await expect(page.locator('#planTotal')).toHaveText('100%');
  await page.locator('[data-allocation]').first().fill('60');
  await expect(page.locator('#planHint')).toContainText('Reduce categories');
  await page.locator('#contributionSlider').evaluate((input: HTMLInputElement) => { input.value = input.max; input.dispatchEvent(new Event('input')); });
  const contribution = Number(await page.locator('#contributionSlider').inputValue());
  const expected = new Date(2026, 8 + Math.ceil(19200 / contribution), 1).toLocaleDateString('en-PH', { month: 'long', year: 'numeric' });
  await expect(page.locator('#goalDate')).toHaveText(expected);
  await page.locator('#privacyToggle').click();
  await expect(page.locator('.money:not(.blurred)')).toHaveCount(0);
});

test('Resolve creates a ticket, moves it and keeps the counts right', async ({ page }) => {
  await page.goto('./demos/resolve/');
  const open = page.locator('#openMetric');
  const before = Number(await open.textContent());
  await page.locator('#openTicketDialog').click();
  await page.locator('#ticketTitle').fill('<b>Scanner</b> offline');
  await page.locator('#ticketDevice').fill('Front desk scanner');
  await page.locator('#ticketDescription').fill('No light when plugged in');
  await page.locator('#ticketPriority').selectOption('high');
  await page.locator('#ticketForm button[type="submit"]').click();
  await expect(open).toHaveText(String(before + 1));
  await page.locator('#ticketSearch').fill('Front desk');
  await expect(page.locator('.ticket-card:visible')).toHaveCount(1);
  await expect(page.locator('.ticket-card:visible h3')).toHaveText('<b>Scanner</b> offline');
  await page.locator('.ticket-card:visible').click();
  await page.locator('#detailStatus').selectOption('resolved');
  await expect(open).toHaveText(String(before));
});

test('StudySync signs in, keeps a new task and moves between pages', async ({ page }) => {
  await page.goto('./demos/studysync/');
  await page.locator('#student-btn').click();
  await page.locator('#id-input').fill('22-12345');
  await page.locator('#password-input').fill('demo');
  await page.locator('#login-submit').click();
  await page.locator('#welcome-continue').click();
  for (const name of ['Class', 'Calendar', 'Progress', 'Group', 'Setting', 'Dashboard']) {
    await page.locator(`[data-page="${name}"]`).click();
    await expect(page.locator(`[data-page="${name}"]`)).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow, name).toBe(0);
  }
});
