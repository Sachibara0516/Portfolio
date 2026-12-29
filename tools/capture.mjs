/* Regenerates the project screenshots, social image and touch icon from the built site:
   npm run build && npm run capture */
import { preview } from 'astro';
import { chromium } from 'playwright';

const out = (name) => new URL(`../src/assets/projects/${name}.png`, import.meta.url).pathname;
const publicFile = (name) => new URL(`../public/${name}`, import.meta.url).pathname;
const server = await preview({ root: new URL('..', import.meta.url).pathname, server: { port: 4331 }, logLevel: 'error' });
const browser = await chromium.launch();

const open = async (slug, viewport) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await page.goto(`http://localhost:4331/demos/${slug}/?date=2026-09-15`);
  if (slug === 'studysync') {
    await page.click('#student-btn');
    await page.fill('#id-input', '22-12345');
    await page.fill('#password-input', 'demo');
    await page.click('#login-submit');
    await page.click('#welcome-continue');
  }
  await page.addStyleTag({ content: '.demo-bar,.demo-back{display:none!important}.prototype-stage{min-height:100vh!important}html{font-size:17px!important}*{caret-color:transparent!important}' });
  await page.evaluate(() => { document.activeElement?.blur(); window.scrollTo(0, 0); });
  return page;
};

const details = {
  pyrewall: async (page) => { await page.click('[data-pyre-view="Security events"]'); await page.setViewportSize({ width: 700, height: 900 }); return page.locator('.events-panel'); },
  studysync: async (page) => { await page.click('[data-page="Calendar"]'); return page; },
  carepath: async (page) => { await page.click('[data-care="General consultation"]'); await page.click('#nextStep'); await page.click('[data-time="10:15 AM"]'); return page.locator('.booking-card'); },
  finwell: async (page) => { await page.click('[data-fin-view="Goals"]'); return page.locator('.fin-main'); },
  resolve: async (page) => { await page.click('#openTicketDialog'); return page.locator('#ticketDialog'); },
};

await Promise.all(Object.entries(details).map(async ([slug, detail]) => {
  const desktop = await open(slug, { width: 1280, height: 820 });
  await desktop.screenshot({ path: out(`${slug}-main`) });
  const target = await detail(desktop);
  await desktop.waitForTimeout(300);
  await target.screenshot({ path: out(`${slug}-detail`), ...(target === desktop && { clip: { x: 210, y: 0, width: 1070, height: 540 } }) });
  const mobile = await open(slug, { width: 390, height: 780 });
  await mobile.screenshot({ path: out(`${slug}-mobile`) });
}));

const social = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' });
await social.goto('http://localhost:4331/', { waitUntil: 'networkidle' });
await social.addStyleTag({ content: `.site-header,.hero .actions,.skip{display:none!important}
  .hero{height:630px!important;min-height:0!important}.hero .big{top:90px!important}.hero picture{height:560px!important}` });
await social.evaluate(() => { document.querySelector('.hero .copy').style.visibility = 'hidden'; window.dispatchEvent(new Event('scroll')); });
await social.waitForTimeout(2500);
await social.screenshot({ path: publicFile('og.png') });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.goto('http://localhost:4331/favicon.svg');
await icon.screenshot({ path: publicFile('apple-touch-icon.png') });

await browser.close();
await server.stop();
