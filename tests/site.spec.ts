import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { demos, pages, slugs } from './pages';

for (const path of [...pages, ...demos]) {
  test(`/${path} loads cleanly and never scrolls sideways`, async ({ page }) => {
    const problems: string[] = [];
    // The test machine draws WebGL in software and logs a driver notice about its own speed.
    page.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !message.text().includes('GPU stall')) problems.push(message.text()); });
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
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Nothing at this address');
});

test('filters and arrow keys move through the projects', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('#workIndex')).toHaveText('01 / 05');
  await page.locator('#workTrack').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#workName')).toHaveText('FinWell');
  for (const [filter, count] of [['IT & security', 2], ['Education', 1], ['Health & finance', 2], ['All', 5]] as const) {
    const button = page.locator('.filters').getByRole('button', { name: filter });
    await button.click();
    await expect(button).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.filters [aria-pressed="true"]')).toHaveCount(1);
    await expect(page.locator('#projectCount')).toHaveText(new RegExp(`^${count} project`));
    await expect(page.locator('#workIndex')).toHaveText(`01 / 0${count}`);
  }
});

test('case studies open over the page, step through all five and return focus', async ({ page }) => {
  await page.goto('./');
  const button = page.getByRole('link', { name: 'Case study: PyreWall' });
  await button.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#caseStudy');
  const seen = new Set<string>();
  for (let step = 0; step < slugs.length; step += 1) {
    seen.add((await dialog.locator('#caseTitle').textContent())!);
    await expect(dialog.locator('.case-sec')).toHaveCount(7);
    await dialog.locator('#caseNext').click();
  }
  expect(seen.size).toBe(slugs.length);
  await expect(dialog.locator('#caseTitle')).toHaveText('PyreWall');
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(button).toBeFocused();
});

test('a case study leads to its page, the demo and back', async ({ page }) => {
  await page.goto('./');
  await page.getByRole('link', { name: 'Case study: PyreWall' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('link', { name: 'Open full page' }).click();
  await expect(page).toHaveURL(/\/projects\/pyrewall\/$/);
  await page.getByRole('link', { name: 'Explore demo' }).click();
  await expect(page).toHaveURL(/\/demos\/pyrewall\/$/);
  await page.getByRole('link', { name: /case study/i }).click();
  await expect(page).toHaveURL(/\/projects\/pyrewall\/$/);
});

const { headers } = JSON.parse(readFileSync('vercel.json', 'utf8')) as { headers: { headers: { key: string; value: string }[] }[] };
test('the whole page runs under the production security headers, animation included', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text()); });
  page.on('pageerror', (error) => problems.push(error.message));
  await page.route('**/*', async (route) => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), ...Object.fromEntries(headers[0].headers.map(({ key, value }) => [key.toLowerCase(), value])) } });
  });
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('./');
  for (const id of ['stage', 'work', 'skills', 'credentials', 'contact']) {
    await page.evaluate((target) => document.getElementById(target)!.scrollIntoView({ behavior: 'instant' }), id);
    // The desk's shaders compile here, so a broken one is caught as a console error.
    if (id === 'stage') await expect(page.locator('#stage')).toHaveClass(/is-3d/, { timeout: 15000 });
    await page.waitForTimeout(500);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), id).toBe(0);
  }
  expect(problems).toEqual([]);
});

test('the guide answers every suggested question and admits what it does not cover', async ({ page }) => {
  await page.goto('./');
  await page.locator('#contact').getByRole('button', { name: 'Ask the assistant first' }).click();
  const dialog = page.locator('#assistant');
  await expect(dialog).toContainText('not an AI');
  const log = page.locator('#chatLog');
  const ask = async (question: string) => { await page.locator('#chatInput').fill(question); await page.keyboard.press('Enter'); };
  const { answers } = JSON.parse((await page.locator('#guideAnswers').textContent())!) as { answers: { question: string; text: string }[] };
  for (const { question, text } of answers) { await ask(question); await expect(log.locator('.msg').last(), question).toContainText(text); }
  await ask('zzzz');
  await expect(log.locator('.msg').last()).toContainText('doesn’t cover that');
  await ask('Tell me about Resolve');
  await log.locator('.msg').last().getByRole('link', { name: /case study/i }).click();
  await expect(page).toHaveURL(/\/projects\/resolve\/$/);
});

test('contact starts an email, copies the address and links to GitHub', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  const contact = page.locator('#contact');
  const email = (await contact.locator('#copyEmail').getAttribute('data-email'))!;
  const compose = new URL((await contact.getByRole('link', { name: 'Start a conversation' }).getAttribute('href'))!);
  expect(compose.host).toBe('mail.google.com');
  expect(compose.searchParams.get('to')).toBe(email);
  await expect(contact.locator(`a[href="mailto:${email}"]`)).toBeVisible();
  await contact.locator('#copyEmail').click();
  await expect(contact.locator('#copyState')).not.toBeEmpty();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(email);
  await expect(contact.locator('a[href="https://github.com/Sachibara0516"]')).toBeVisible();
});

test('certificates open in a dialog, close with Escape and return focus', async ({ page }) => {
  await page.goto('./');
  const link = page.getByRole('link', { name: /Computer Systems Servicing/ }).and(page.locator('[data-cert]')); // the carousel re-orders its cards
  await link.focus();
  await page.keyboard.press('Enter');
  const dialog = page.locator('#certViewer');
  await expect(dialog).toBeVisible();
  await expect.poll(() => dialog.locator('img').evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(300);
  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(link).toBeFocused();
});

test('the theme choice survives navigation', async ({ page }) => {
  await page.goto('./');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await page.getByRole('button', { name: 'Switch to dark theme' }).click();
  await page.goto('./projects/resolve/');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Switch to light theme' })).toBeVisible();
});

test('the mobile menu opens, closes and navigates', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('./');
  const menu = page.locator('#menuToggle');
  const link = page.locator('#mobileNav').getByRole('link', { name: 'Skills' });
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
  await expect(page.locator('#work h3:visible')).toHaveCount(5);
  await page.getByRole('link', { name: 'Explore demo: PyreWall' }).click();
  await expect(page).toHaveURL(/\/demos\/pyrewall\/$/);
  await page.goBack();
  await expect(page.locator('#contact').getByRole('link', { name: 'Start a conversation' })).toBeVisible();
  await context.close();
});

test('private details stay out of every page', async ({ page }) => {
  for (const path of [...pages, ...demos]) {
    await page.goto(`./${path}`);
    // Philippine mobile numbers, with or without the country code.
    expect((await page.content()).replace(/[\s-]/g, '')).not.toMatch(/(?<!\d)(?:\+63|0)9\d{9}(?!\d)/);
  }
});

test('the footer name fills the width and is never clipped', async ({ page }) => {
  for (const width of [320, 390, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('./');
    const { mark, path, wrap } = await page.locator('.wordmark2').evaluate((svg) => {
      const box = (node: Element) => { const { left, right, top, bottom } = node.getBoundingClientRect(); return { left, right, top, bottom }; };
      return { mark: box(svg), path: box(svg.querySelector('path')!), wrap: box(svg.parentElement!) };
    });
    for (const side of ['left', 'right', 'top', 'bottom'] as const) expect(Math.abs(mark[side] - path[side]), `${side} at ${width}px`).toBeLessThan(1.5);
    expect(Math.abs(wrap.left - path.left)).toBeLessThan(1.5);
    expect(Math.abs(wrap.right - path.right)).toBeLessThan(1.5);
  }
});
