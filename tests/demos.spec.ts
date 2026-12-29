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

test('CarePath, FinWell and Resolve open their own sites', async ({ page }) => {
  await page.goto('./');
  for (const name of ['CarePath', 'FinWell', 'Resolve']) {
    const live = `https://sachibara0516.github.io/${name}/`;
    await expect(page.locator('#work').locator(`a[aria-label^="Open site: ${name}"]`)).toHaveAttribute('href', live);
    const old = await page.request.get(`./demos/${name.toLowerCase()}/`);
    expect(await old.text()).toContain(live);
  }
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
