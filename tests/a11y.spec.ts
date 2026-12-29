import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { demos, pages } from './pages';

const violations = async (page: Page) => {
  const { violations: found } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice']).analyze();
  return found.flatMap(({ id, nodes }) => nodes.map(({ target, any }) => `${id}: ${target.join(' ')} ${any[0]?.message ?? ''}`));
};

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of [...pages, 'missing-page/']) {
    for (const width of [390, 1440]) {
      test(`/${path} has no axe violations, ${colorScheme}, ${width}px`, async ({ page }) => {
        await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`./${path}`);
        expect(await violations(page)).toEqual([]);
      });
    }
  }
}

for (const colorScheme of ['light', 'dark'] as const) {
  for (const width of [390, 1440]) {
    test(`dialogs, clock and guide have no axe violations, ${colorScheme}, ${width}px`, async ({ page }) => {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 900 });
      await page.goto('./');
      const open = async (selector: string, dialog: string) => {
        await page.locator(selector).first().focus();
        await page.keyboard.press('Enter');
        await expect(page.locator(dialog)).toBeVisible();
        await page.waitForTimeout(400); // focusing scrolls the page, which fades the clock in or out
        expect(await violations(page), dialog).toEqual([]);
        await page.keyboard.press('Escape');
        await expect(page.locator(dialog)).toBeHidden();
      };
      await open('#work [data-case]', '#caseStudy');
      await open('[data-cert]', '#certViewer');
      await open('#contact [data-assistant-open]', '#assistant');
      await page.evaluate(() => window.scrollTo(0, 2000));
      if (width > 700) await open('#worldClockToggle', '#worldClockPanel');
    });
  }
}

// Each prototype is checked in every view a visitor can reach, not only the first one.
const click = (...selectors: string[]) => async (page: Page) => { for (const selector of selectors) await page.locator(selector).first().click(); };
const signIn = async (page: Page) => {
  await page.locator('#student-btn').click();
  await page.locator('#id-input').fill('22-12345');
  await page.locator('#password-input').fill('demo');
  await click('#login-submit', '#welcome-continue')(page);
};
const studyPage = (name: string) => async (page: Page) => { await signIn(page); await page.locator(`[data-page="${name}"]`).click(); };
const start = async () => {};
const care = ['[data-care="General consultation"]', '#nextStep'];
const views: Record<string, Record<string, (page: Page) => Promise<void>>> = {
  'demos/pyrewall/': { start, traffic: click('[data-pyre-view="Live traffic"]'), events: click('[data-pyre-view="Security events"]') },
  'demos/carepath/': {
    start,
    times: click(...care, '[data-time="10:15 AM"]'),
    review: click(...care, '[data-time="10:15 AM"]', '#nextStep'),
    confirmed: click(...care, '[data-time="10:15 AM"]', '#nextStep', '#nextStep'),
    'high contrast': click('#contrastToggle', ...care, '[data-time="10:15 AM"]'),
    'large text': click('#textToggle'),
  },
  'demos/finwell/': { start, plan: click('[data-fin-view="Monthly plan"]'), goals: click('[data-fin-view="Goals"]') },
  'demos/resolve/': { start, mine: click('[data-filter="mine"]'), 'new ticket': click('#openTicketDialog'), 'ticket detail': click('.ticket-card') },
  'demos/studysync/': {
    start,
    login: click('#student-btn'),
    ...Object.fromEntries(['Dashboard', 'Class', 'Calendar', 'Progress', 'Group', 'Setting'].map((name) => [name, studyPage(name)])),
    subject: async (page) => { await studyPage('Class')(page); await page.locator('.subjects-container button').first().click(); },
    'group details': async (page) => {
      await studyPage('Group')(page);
      await page.locator('#new-group-name').fill('Thesis team');
      await click('#create-group-btn', '#group-list li')(page);
    },
  },
};

for (const path of demos) {
  for (const [view, open] of Object.entries(views[path])) {
    for (const width of [390, 1440]) {
      test(`/${path} ${view} has no axe violations or sideways scroll, ${width}px`, async ({ page }) => {
        await page.setViewportSize({ width, height: 900 });
        await page.goto(`./${path}`);
        await open(page);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
        expect(await violations(page)).toEqual([]);
      });
    }
  }
}
