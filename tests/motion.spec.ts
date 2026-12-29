import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { slugs } from './pages';

// The animated version: visitors who have not asked for reduced motion.
test.use({ reducedMotion: 'no-preference' });
test.describe.configure({ timeout: 60_000 });

const ready = async (page: Page) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveClass(/motion/);
  await expect(page.locator('[data-strand]')).toHaveClass(/on/, { timeout: 20_000 });
};

for (const width of [390, 1440]) {
  test(`scenes run without errors or sideways scroll, ${width}px`, async ({ page }) => {
    const problems: string[] = [];
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
    await page.setViewportSize({ width, height: 850 });
    await ready(page);
    for (const selector of ['.hero', '[data-act="networks"]', '[data-act="people"]', '[data-gallery]', '#about', '#credentials', '#contact', 'footer']) {
      await page.locator(selector).evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(150);
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), selector).toBe(0);
    }
    expect(problems).toEqual([]);
  });

  test(`the animated page has no axe violations, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 850 });
    await ready(page);
    for (const selector of ['.hero', '[data-gallery]', '#contact']) {
      await page.locator(selector).evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
      await page.waitForTimeout(700);
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze();
      expect(violations.flatMap(({ id, nodes }) => nodes.map(({ target }) => `${id}: ${target.join(' ')}`))).toEqual([]);
    }
  });
}

test('the gallery index brings a project on stage and its picture opens the case study', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await ready(page);
  await page.locator('[data-gallery]').evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
  await page.getByRole('button', { name: 'FinWell' }).click();
  await expect(page.locator('[data-project="finwell"]')).toHaveClass(/on/, { timeout: 15_000 });
  await expect(page.getByRole('button', { name: 'FinWell' })).toHaveAttribute('aria-current', 'true');
  await page.waitForTimeout(1500);
  await page.mouse.click(1000, 420);
  await expect(page).toHaveURL(/\/projects\/finwell\/$/);
});

test('tabbing through the gallery shows each focused project', async ({ page }) => {
  await ready(page);
  await page.locator('[data-gallery]').evaluate((element) => element.scrollIntoView({ behavior: 'instant' }));
  await page.locator('[data-project="pyrewall"] h3 a').focus();
  for (const slug of slugs.slice(1)) {
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.locator(`[data-project="${slug}"]`)).toHaveClass(/on/, { timeout: 10_000 });
    await expect(page.locator(`[data-project="${slug}"] h3 a`)).toBeFocused();
  }
});

test('pause motion stops the pearls', async ({ page }) => {
  await page.setViewportSize({ width: 900, height: 700 });
  await ready(page);
  const button = page.getByRole('button', { name: 'Pause motion' });
  await button.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  // Everything eases to rest, then two frames in a row are identical.
  let previous = await page.screenshot();
  await expect.poll(async () => {
    const next = await page.screenshot();
    const still = next.equals(previous);
    previous = next;
    return still;
  }, { timeout: 40_000, intervals: [600] }).toBe(true);
});

test('without WebGL the projects are a plain list', async ({ page }) => {
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null; });
  await page.goto('./');
  await expect(page.locator('html')).not.toHaveClass(/motion/);
  for (const slug of slugs) await expect(page.locator(`[data-project="${slug}"] .screen`)).toBeVisible();
});
