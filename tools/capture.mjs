/* Regenerates the project screenshots, social image and touch icon from the built site:
   npm run build && npm run capture */
import { readFileSync } from 'node:fs';
import { preview } from 'astro';
import { chromium } from 'playwright';

const out = (name) => new URL(`../src/assets/projects/${name}.png`, import.meta.url).pathname;
const publicFile = (name) => new URL(`../public/${name}`, import.meta.url).pathname;
const server = await preview({ root: new URL('..', import.meta.url).pathname, server: { port: 4331 }, logLevel: 'error' });
const browser = await chromium.launch();

// The sites ask for Georgia. Gelasio has the same letter widths and is free to install.
const serif = [400, 500].flatMap((weight) => ['normal', 'italic'].map((style) => {
  const file = readFileSync(new URL(`../node_modules/@fontsource/gelasio/files/gelasio-latin-${weight}-${style}.woff2`, import.meta.url)).toString('base64');
  return `@font-face{font-family:Georgia;font-weight:${weight};font-style:${style};src:url(data:font/woff2;base64,${file})}`;
})).join('');
// Each project is captured from its own site. PyreWall is a desktop app: see the README.
const sites = { carepath: 'CarePath', finwell: 'FinWell', resolve: 'Resolve' };
const open = async (slug, viewport) => {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 2, reducedMotion: 'reduce' });
  await page.goto(sites[slug] ? `https://sachibara0516.github.io/${sites[slug]}/` : `http://localhost:4331/demos/${slug}/?date=2026-09-15`);
  if (slug === 'studysync') {
    await page.click('#student-btn');
    await page.fill('#id-input', '22-12345');
    await page.fill('#password-input', 'demo');
    await page.click('#login-submit');
    await page.click('#welcome-continue');
  }
  await page.addStyleTag({ content: `${sites[slug] ? serif : 'html{font-size:17px!important}'}.demo-back{display:none!important}*{caret-color:transparent!important}` });
  await page.evaluate(async () => { await document.fonts.ready; document.activeElement?.blur(); window.scrollTo(0, 0); });
  await page.waitForTimeout(300);
  return page;
};

const details = {
  studysync: async (page) => { await page.click('[data-page="Calendar"]'); return page; },
  carepath: async (page) => { await page.fill('#date', '2027-01-15'); await page.click('#find'); return page.locator('#booking'); },
  finwell: async (page) => { await page.locator('#tools').scrollIntoViewIfNeeded(); return page.locator('#tools'); },
  resolve: async (page) => { await page.click('#newticket'); return page.locator('.dialog'); },
};

await Promise.all(Object.entries(details).map(async ([slug, detail]) => {
  const desktop = await open(slug, { width: 1280, height: 820 });
  await desktop.screenshot({ path: out(`${slug}-main`) });
  const target = await detail(desktop);
  await desktop.waitForTimeout(300);
  await target.screenshot({ path: out(`${slug}-detail`), ...(target === desktop && { clip: { x: 210, y: 0, width: 1070, height: 540 } }) });
}));

// The home page scene separates CarePath's real screen into wireframe, layout and finished layers.
const parts = ':is(.brand,.primary,.kicker,h1,h2,.hero-copy>p,.trust span,.booking,.field label,.field select,.booking>p)';
const layers = {
  mobile: '',
  wireframe: `body *{color:transparent!important}${parts}{outline:3px solid #fff!important;outline-offset:-1px;border-radius:8px}`,
  layout: `body *{color:transparent!important}${parts}{background:rgba(255,255,255,.42)!important;border-radius:10px}.booking{background:rgba(255,255,255,.16)!important;border:2px solid rgba(255,255,255,.5)!important}`,
};
for (const [name, content] of Object.entries(layers)) {
  const page = await open('carepath', { width: 390, height: 780 });
  if (content) await page.addStyleTag({ content: `*,*::before,*::after{transition:none!important;background:transparent!important;box-shadow:none!important;border-color:transparent!important;backdrop-filter:none!important}select{appearance:none!important}${content}` });
  const path = name === 'mobile' ? out('carepath-mobile') : new URL(`../src/assets/scene/carepath-${name}.png`, import.meta.url).pathname;
  await page.screenshot({ path, omitBackground: name !== 'mobile' });
}

const social = await browser.newPage({ viewport: { width: 1200, height: 630 }, colorScheme: 'light', reducedMotion: 'reduce' });
await social.goto('http://localhost:4331/', { waitUntil: 'networkidle' });
await social.addStyleTag({ content: '.site-header,.skip,.world-clock,.dock,.tapes,.hero-proof{display:none!important}.hero{min-height:630px!important;padding:44px 0 0!important}.hero-portrait{width:330px!important}.hero-copy{font-size:19px!important}' });
await social.screenshot({ path: publicFile('og.png') });

const icon = await browser.newPage({ viewport: { width: 180, height: 180 } });
await icon.goto('http://localhost:4331/favicon.svg');
await icon.evaluate(() => document.querySelector('rect').setAttribute('rx', '0'));
await icon.screenshot({ path: publicFile('apple-touch-icon.png') });

await browser.close();
await server.stop();
