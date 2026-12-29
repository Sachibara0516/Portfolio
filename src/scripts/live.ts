/** Runs the home page scenes: satin, pearls and the project gallery. */
import { satin } from './satin';

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Holds still around whole numbers, so each scene gets time to be read. */
const hold = (v: number, rest: number) => {
  const step = Math.floor(v);
  const t = clamp((v - step - rest) / (1 - rest * 2));
  return step + t * t * (3 - 2 * t);
};

export async function start() {
  const root = document.documentElement;
  if (!root.classList.contains('scene')) return;
  const $ = <T extends HTMLElement>(selector: string) => document.querySelector<T>(selector)!;
  const cloth = $<HTMLCanvasElement>('[data-satin]');
  const front = $<HTMLCanvasElement>('[data-strand]');
  const back = satin(cloth);
  if (!back) { root.classList.remove('scene', 'motion'); return; }
  const motion = root.classList.contains('motion');
  const [hero, work, closing] = [$('.hero'), $('[data-gallery]'), $('#contact')];
  const acts = [...document.querySelectorAll<HTMLElement>('[data-act]')];
  const cards = [...work.querySelectorAll<HTMLElement>('[data-project]')];
  const marks = [...work.querySelectorAll<HTMLButtonElement>('[data-go]')];
  const pause = $<HTMLButtonElement>('.pause');
  const pointer = { x: 0.5, y: 0.5, active: false };
  const light = { x: 0, y: 0.2 };
  const bounds = (element: Element) => element.getBoundingClientRect();
  const visible = (element: Element) => { const { top, bottom } = bounds(element); return bottom > 0 && top < innerHeight; };

  let pearls: ReturnType<(typeof import('./strand'))['strand']> | null = null;
  let shots: ReturnType<(typeof import('./gallery'))['gallery']> | null = null;
  let [time, last, act, at, shown, tick, since, awake] = [4, 0, 0, 0, -1, 0, 0, 0];
  let paused = false;
  // Slow devices first draw fewer pixels, then only draw while someone is scrolling or pointing.
  let lite = false;
  let still = false;

  const actNow = () => {
    if (bounds(closing).top < innerHeight * 1.3) return 4;
    // Scroll distance at which each scene sits centred on the screen.
    const stops = [hero, ...acts].map((element, i) => { const box = bounds(element); return i === 0 ? box.top : box.top + (box.height - innerHeight) / 2; });
    const next = stops.findIndex((stop) => stop > 0);
    if (next === 0) return 0;
    if (next < 0) return acts.length;
    return hold(next - 1 + -stops[next - 1] / (stops[next] - stops[next - 1]), 0.24);
  };
  const projectNow = () => {
    const box = bounds(work);
    return hold(clamp(-box.top / (box.height - innerHeight)) * (cards.length - 1), 0.2);
  };
  const goTo = (i: number, behavior: ScrollBehavior = 'smooth') => {
    const box = bounds(work);
    scrollTo({ top: scrollY + box.top + ((box.height - innerHeight) * i) / (cards.length - 1), behavior });
  };
  const show = (i: number) => {
    if (i === shown) return;
    shown = i;
    cards.forEach((card, n) => card.classList.toggle('on', n === i));
    marks.forEach((mark, n) => { if (n === i) mark.setAttribute('aria-current', 'true'); else mark.removeAttribute('aria-current'); });
  };

  const draw = (delta: number) => {
    const target = actNow();
    const dark = [hero, ...acts, $('#work'), closing, $('footer')].some(visible);
    // Coming from a light section there is nothing to travel from, so settle at once.
    if (!motion) act = Math.round(target);
    else if (Math.abs(target - act) > 1.2 || target === 4) act = target;
    else act += (target - act) * (1 - Math.exp(-delta * 7));
    light.x += ((pointer.x - 0.5) * 1.4 - light.x) * 0.05;
    light.y += ((0.5 - pointer.y) * 1.2 + 0.2 - light.y) * 0.05;
    if (dark && (!lite || tick % 3 === 0)) back.draw(time, light, clamp(act / 4), scrollY / innerHeight * 0.16);
    const worn = [hero, ...acts, closing].some(visible);
    front.style.visibility = worn ? '' : 'hidden';
    if (worn) pearls?.render({ time, delta, act, pointer });
    if (motion) {
      acts.forEach((element, i) => element.style.setProperty('--seen', String(i === acts.length - 1 && act >= i + 1 ? 1 : clamp(1.45 - Math.abs(act - i - 1) * 2.6))));
      if (visible(work)) {
        const goal = projectNow();
        at += (goal - at) * (1 - Math.exp(-delta * 6));
        show(Math.round(at));
        shots?.render(time, at, (goal - at) * 2.2, pointer);
      }
    }
  };

  const loop = (now: number) => {
    requestAnimationFrame(loop);
    if (still && now > awake) { last = now; return; }
    const delta = Math.min(0.05, (now - last) / 1000);
    last = now;
    tick += 1;
    if (tick % 24 === 0) {
      const frame = (now - since) / 24;
      if (since && frame > 60) still = true;
      if (since && frame > 26 && !lite) { lite = true; pearls?.lighten(); }
      since = now;
    }
    if (!paused) time += delta;
    draw(delta);
  };

  const resize = () => {
    back.resize(cloth.clientWidth, cloth.clientHeight);
    pearls?.resize();
    shots?.resize();
    if (lite) pearls?.lighten();
    if (!motion) draw(0);
  };
  new ResizeObserver(resize).observe(cloth);
  resize();
  cloth.classList.add('on');

  if (motion) {
    const wake = () => { awake = performance.now() + 1500; };
    ['scroll', 'pointermove', 'resize'].forEach((name) => addEventListener(name, wake, { passive: true }));
    show(0);
    marks.forEach((mark, i) => mark.addEventListener('click', () => goTo(i)));
    // Tabbing to a project that is off stage brings it on.
    cards.forEach((card, i) => card.addEventListener('focusin', ({ target }) => { if (i !== shown && (target as Element).matches(':focus-visible')) goTo(i, 'instant'); }));
    if (matchMedia('(hover: hover)').matches) {
      addEventListener('pointermove', ({ clientX, clientY }) => { pointer.x = clientX / innerWidth; pointer.y = clientY / innerHeight; pointer.active = true; }, { passive: true });
      root.addEventListener('pointerleave', () => { pointer.active = false; });
    }
    pause.addEventListener('click', () => { paused = !paused; pause.setAttribute('aria-pressed', String(paused)); });
    requestAnimationFrame(loop);
  } else addEventListener('scroll', () => requestAnimationFrame(() => draw(0)), { passive: true });

  // The 3D library arrives after the page has painted.
  if (document.readyState !== 'complete') await new Promise((done) => addEventListener('load', done, { once: true }));
  try {
    const { strand } = await import('./strand');
    pearls = strand(front, $<HTMLImageElement>('.hero img'), closing, acts[acts.length - 1]);
    pearls.resize();
    front.classList.add('on');
    if (motion) {
      const { gallery } = await import('./gallery');
      shots = gallery(work.querySelector('canvas')!, cards.map(({ dataset }) => ({ main: dataset.main!, mobile: dataset.mobile! })));
      shots.resize();
      awake = performance.now() + 2500;
    } else {
      draw(0);
      $('.hero img').addEventListener('load', () => draw(0), { once: true });
      setTimeout(() => draw(0), 400);
    }
  } catch {
    // Without 3D, the projects fall back to the plain list.
    if (!shots) root.classList.remove('motion');
  }
}
