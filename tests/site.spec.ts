import { expect, test } from '@playwright/test';
import { demos, pages, slugs } from './pages';

for (const path of [...pages, ...demos]) {
  test(`/${path} loads cleanly and never scrolls sideways`, async ({ page }) => {
    const problems: string[] = [];
    // Software rendering in the test browser logs GPU timing notes that real devices don't.
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !/GPU stall|GL Driver/.test(message.text())) problems.push(message.text()); });
    page.on('pageerror', (error) => problems.push(error.message));
    page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`); });
    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`./${path}`);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(overflow, `overflow at ${width}px`).toBe(0);
    }
    expect(problems).toEqual([]);
  });
}

test('every internal link and asset resolves', async ({ page, request, baseURL }) => {
  const origin = new URL(baseURL!).origin;
  const targets = new Set<string>();
  const anchors: { page: string; href: string }[] = [];
  for (const path of [...pages, ...demos, 'missing-page/']) {
    await page.goto(`./${path}`);
    const found = await page.$$eval('a[href], link[href], script[src], img[src]', (nodes) =>
      nodes.map((node) => (node as HTMLAnchorElement).href || (node as HTMLImageElement).src));
    for (const href of found.filter((item) => item.startsWith(origin))) {
      targets.add(href.split('#')[0]);
      if (href.includes('#')) anchors.push({ page: path, href });
    }
  }
  targets.delete(new URL('./missing-page/', baseURL).href);
  for (const target of targets) {
    // The canonical URL is absolute to production, so it is never in this set.
    expect((await request.get(target)).status(), target).toBe(200);
  }
  for (const { page: from, href } of anchors) {
    if (from === 'missing-page/' && href.endsWith('#main')) continue;
    await page.goto(href);
    expect(await page.locator(`[id="${href.split('#')[1]}"]`).count(), `${href} linked from /${from}`).toBe(1);
  }
});

test('pages carry search and sharing metadata', async ({ page, request }) => {
  const titles = new Set<string>();
  for (const path of pages) {
    await page.goto(`./${path}`);
    titles.add(await page.title());
    expect((await page.locator('meta[name="description"]').getAttribute('content'))!.length).toBeGreaterThan(50);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `https://sachibuendia.vercel.app/${path}`);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /^https:.*og\.png$/);
    await expect(page.locator('h1')).toHaveCount(1);
  }
  expect(titles.size).toBe(pages.length);
  const sitemap = await (await request.get('./sitemap.xml')).text();
  for (const path of pages) expect(sitemap).toContain(`<loc>https://sachibuendia.vercel.app/${path}</loc>`);
  expect(await (await request.get('./robots.txt')).text()).toContain('sitemap.xml');
  expect((await request.get('./og.png')).headers()['content-type']).toContain('image/png');
});

test('an unknown address shows the 404 page', async ({ page }) => {
  const response = await page.goto('./missing-page/');
  expect(response!.status()).toBe(404);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('This thread leads nowhere');
});

test('project cards lead to case studies, which lead to demos and on to the next project', async ({ page }) => {
  await page.goto('./');
  for (const slug of slugs) await expect(page.locator(`#work a[href$="/projects/${slug}/"]`).first()).toBeVisible();
  await page.locator('#work a[href$="/projects/carepath/"]').first().click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CarePath');
  await page.getByRole('link', { name: 'Open the demo' }).click();
  await expect(page).toHaveURL(/\/demos\/carepath\/$/);
  await page.getByRole('link', { name: /case study/i }).click();
  await expect(page).toHaveURL(/\/projects\/carepath\/$/);
});

test('contact form explains missing fields, then prepares the email', async ({ page }) => {
  await page.goto('./');
  const form = page.locator('#contact-form');
  await page.getByRole('button', { name: 'Write the email' }).click();
  await expect(page.getByLabel('Your name')).toBeFocused();
  await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'true');
  await expect(page.getByText('Write a short message first.')).toBeVisible();

  await page.locator('[data-topic]').nth(1).click();
  await expect(page.getByLabel('Topic')).toHaveValue((await page.locator('[data-topic]').nth(1).getAttribute('data-topic'))!);
  await page.getByLabel('Your name').fill('Ana & Co');
  await expect(page.getByLabel('Your name')).toHaveAttribute('aria-invalid', 'false');
  await page.getByLabel('Message').fill('Hello?\nLine two');
  await page.getByRole('button', { name: 'Write the email' }).click();
  await expect(form.getByRole('status')).toContainText('email app');
  const mail = new URL((await form.getAttribute('data-last-href'))!);
  expect(mail.protocol).toBe('mailto:');
  expect(mail.searchParams.get('subject')).toBe('UI/UX design: message from Ana & Co');
  expect(mail.searchParams.get('body')).toContain('Hello?\nLine two');
});

test('copy address puts the email on the clipboard', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await page.locator('[data-copy]').click();
  await expect(page.locator('[data-copy]')).toHaveText('Address copied');
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(await page.locator('[data-copy]').getAttribute('data-copy'));
});

test('the thread map changes panel by keyboard', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
  const button = page.getByRole('button', { name: 'Teaching English' });
  await button.focus();
  await page.keyboard.press('Enter');
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-panel]:visible')).toHaveCount(1);
  await expect(page.locator('[data-panel]:visible h4')).toHaveText('Teaching English');
  await expect(page.locator('.thread.on')).toHaveCount(4);
});

test('certificates open in a dialog, close with Escape and return focus', async ({ page }) => {
  await page.goto('./');
  const link = page.locator('[data-cert]').first();
  await link.focus();
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog');
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(300);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test('the theme choice survives navigation', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.goto('./projects/resolve/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Dark theme' })).toHaveAttribute('aria-pressed', 'true');
});

test('the mobile menu opens, closes and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.getByRole('button', { name: 'Menu' });
  const link = page.locator('#site-nav').getByRole('link', { name: 'Skills' });
  await expect(link).toBeHidden();
  await menu.click();
  await expect(link).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(link).toBeHidden();
  await menu.click();
  await link.click();
  await expect(link).toBeHidden();
  await expect(page.locator('#skills')).toBeInViewport();
});

test('the skip link is the first stop and moves focus to the content', async ({ page }) => {
  await page.goto('./');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('main')).toBeFocused();
});

test('content is complete without JavaScript', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(baseURL!);
  await expect(page.locator('[data-panel]:visible')).toHaveCount(5);
  await expect(page.locator('#contact').getByRole('link', { name: 'GitHub profile' })).toBeVisible();
  await context.close();
});

test('private details stay out of every page', async ({ page }) => {
  for (const path of [...pages, ...demos]) {
    await page.goto(`./${path}`);
    // Philippine mobile numbers, with or without the country code.
    expect((await page.content()).replace(/[\s-]/g, '')).not.toMatch(/(?<!\d)(?:\+63|0)9\d{9}(?!\d)/);
  }
});
