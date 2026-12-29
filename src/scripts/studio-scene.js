/* The design studio: Meco's real screens floating in space, in three arrangements.
   Act 1 pulls the CarePath screen apart into wireframe, layout and finished design.
   Act 2 brings the service desk forward, act 3 the financial planner and a conversation. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
/* arrives a little past its place, then settles */
const spring = (t) => {
  t = clamp(t) - 1;
  return 1 + 2.4 * t * t * t + 1.4 * t * t;
};
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const DISPLAY = '"Chakra Petch",system-ui,sans-serif',
  MONO = '"Red Hat Mono",ui-monospace,monospace';
const ROSE = '#f283a5',
  PEACH = '#f6c19c',
  WINE = '#8e1f47';

/* where each screen stands in each act: x, y, z, turn, tilt, size */
const PLACES = {
  carepath: [
    [0, 0, 0.3, -0.2, 0.02, 1],
    [-2.6, 0.75, -2.4, 0.5, 0, 0.72],
    [2.75, 0.5, -2.6, -0.55, 0, 0.72],
  ],
  finwell: [
    [2.7, 1.75, -3.4, -0.3, 0, 0.62],
    [2.5, 1.7, -3.6, -0.35, 0, 0.6],
    [-0.35, -0.1, 0.1, 0.3, 0, 1],
  ],
  resolve: [
    [-2.5, 1.75, -4, 0.35, 0, 0.6],
    [0.1, -0.05, 0.1, -0.32, 0, 1],
    [-2.4, 1.75, -3.8, 0.35, 0, 0.6],
  ],
  pyrewall: [
    [2.9, -1.35, -3.6, -0.35, 0, 0.58],
    [1.5, -1.5, -2.2, -0.42, 0, 0.62],
    [2.7, -1.6, -4, -0.4, 0, 0.55],
  ],
  studysync: [
    [-2.5, -1.35, -3.1, 0.4, 0, 0.6],
    [-2.5, -1.4, -3.4, 0.42, 0, 0.58],
    [-2.1, -1.5, -2, 0.42, 0, 0.62],
  ],
};
/* the designer's cursor visits the piece being worked on */
const CURSOR = [
  [1.5, -1.0, 1.3],
  [1.25, -0.8, 1.2],
  [-0.5, -0.95, 1.2],
];

function surface(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (paint) paint(g, w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 8;
  return { g, tex, w, h };
}
function box(g, x, y, w, h, r, fill, stroke, lw = 2) {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = lw;
    g.stroke();
  }
}
function text(g, s, x, y, font, fill, align = 'left') {
  g.font = font;
  g.fillStyle = fill;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.fillText(s, x, y);
}
const picture = (src) =>
  new Promise((done) => {
    const i = new Image();
    i.onload = () => done(i);
    i.onerror = () => done(null);
    i.src = src;
  });

/* a rounded tile with soft edges, centred on its own middle */
function tile(w, h, d, r) {
  const s = new T.Shape(),
    x = w / 2,
    y = h / 2;
  s.moveTo(-x + r, -y);
  s.lineTo(x - r, -y);
  s.absarc(x - r, -y + r, r, -Math.PI / 2, 0);
  s.lineTo(x, y - r);
  s.absarc(x - r, y - r, r, 0, Math.PI / 2);
  s.lineTo(-x + r, y);
  s.absarc(-x + r, y - r, r, Math.PI / 2, Math.PI);
  s.lineTo(-x, -y + r);
  s.absarc(-x + r, -y + r, r, Math.PI, Math.PI * 1.5);
  return solid(s, d);
}
function solid(shape, d, bevel = Math.min(0.03, d / 3)) {
  const g = new T.ExtrudeGeometry(shape, { depth: d - bevel * 2, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelOffset: -bevel, bevelSegments: 5, curveSegments: 14 });
  g.translate(0, 0, -(d - bevel * 2) / 2);
  return g;
}

export function createStudio(canvas, { reduced = false, phone = false, light = false, art = {}, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !phone, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 60),
    world = new T.Group();
  scene.add(world);

  /* softboxes for the reflections */
  const room = new T.Scene();
  room.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: '#1c1215', side: T.BackSide })));
  [
    ['#ffffff', 6, 8, 0.2, 3, 0, 5.8, 1],
    ['#ffffff', 3, 5, 3, 0.2, 2, 2.5, 9.6],
    ['#f283a5', 4, 0.2, 5, 7, -9.6, 1, 1],
    ['#f6b48c', 3.4, 0.2, 5, 5, 9.6, 1, -2],
  ].forEach(([c, k, w, h, d, x, y, z]) => {
    const m = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z);
    room.add(m);
  });
  const pm = new T.PMREMGenerator(renderer);
  scene.environment = pm.fromScene(room, 0.03).texture;
  pm.dispose();

  const sun = new T.DirectionalLight('#ffffff', 2.2);
  sun.position.set(-3, 5, 8);
  sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4.5, bottom: -4.5, near: 1, far: 18 });
  sun.shadow.bias = -0.0008;
  sun.shadow.radius = 6;
  const fill = new T.HemisphereLight('#f9d3de', '#2a1219', 0.8);
  scene.add(sun, fill);

  const add = (parent, geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    parent.add(m);
    return m;
  };
  const gloss = (color, more) => new T.MeshPhysicalMaterial({ color, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.12, ...more });
  const print = (tex, more) => new T.MeshBasicMaterial({ map: tex, transparent: true, toneMapped: false, ...more });
  const frameMat = new T.MeshPhysicalMaterial({ metalness: 0.9, roughness: 0.24, clearcoat: 0.6 });
  const shade = new T.ShadowMaterial({ opacity: 0.34 });
  /* a picture on a tile, with a layer that catches the shadows of whatever floats in front */
  const face = (parent, w, h, tex, z) => {
    add(parent, new T.PlaneGeometry(w, h), print(tex), 0, 0, z, false);
    const s = add(parent, new T.PlaneGeometry(w * 0.985, h * 0.985), shade, 0, 0, z + 0.004, false);
    s.receiveShadow = true;
  };

  /* ---------- the five projects ---------- */
  const screens = {};
  const windowOf = (name) => {
    const g = new T.Group(),
      W = 4,
      H = 2.76;
    add(g, tile(W, H, 0.09, 0.13), frameMat);
    const s = surface(1280, 884, (c, w, h) => box(c, 0, 0, w, h, 34, '#fbf4ef'));
    face(g, W - 0.07, H - 0.07, s.tex, 0.048);
    picture(art[name]).then((i) => {
      const { g: c, w, h } = s;
      c.clearRect(0, 0, w, h);
      c.save();
      c.beginPath();
      c.roundRect(0, 0, w, h, 34);
      c.clip();
      c.fillStyle = '#2a171d';
      c.fillRect(0, 0, w, 64);
      ['#f283a5', '#f6c19c', '#fbe0e8'].forEach((f, n) => {
        c.beginPath();
        c.arc(40 + n * 32, 32, 9, 0, TAU);
        c.fillStyle = f;
        c.fill();
      });
      text(c, name, w / 2, 34, `500 24px ${MONO}`, '#f4c6d3', 'center');
      if (i) c.drawImage(i, 0, 64, w, 820);
      c.restore();
      s.tex.needsUpdate = true;
      request();
    });
    world.add(g);
    screens[name] = g;
    return g;
  };
  ['finwell', 'resolve', 'pyrewall', 'studysync'].forEach(windowOf);

  /* CarePath, as a phone whose screen separates into the stages of its design */
  const care = new T.Group(),
    PW = 1.72,
    PH = 3.44;
  world.add(care);
  screens.carepath = care;
  add(care, tile(PW + 0.13, PH + 0.13, 0.17, 0.26), frameMat);
  add(care, tile(PW + 0.05, PH + 0.05, 0.02, 0.22), gloss('#12090c'), 0, 0, 0.082);
  const sheet = (src, title, back, tint) => {
    const g = new T.Group(),
      s = surface(780, 1560);
    add(g, new T.PlaneGeometry(PW, PH), print(s.tex, { side: T.DoubleSide, depthWrite: !tint }), 0, 0, 0, false);
    picture(src).then((i) => {
      const { g: c, w, h } = s;
      box(c, 3, 3, w - 6, h - 6, 84, back, tint, 5);
      c.save();
      c.beginPath();
      c.roundRect(0, 0, w, h, 84);
      c.clip();
      if (i) {
        if (tint) {
          /* the captured layer is white on clear: colour it */
          const k = surface(w, h).g;
          k.drawImage(i, 0, 0, w, h);
          k.globalCompositeOperation = 'source-in';
          k.fillStyle = tint;
          k.fillRect(0, 0, w, h);
          c.drawImage(k.canvas, 0, 0);
        } else c.drawImage(i, 0, 0, w, h);
      }
      c.restore();
      s.tex.needsUpdate = true;
      request();
    });
    const label = surface(512, 96, (c, w, h) => {
      box(c, 2, 2, w - 4, h - 4, 46, '#1c0f14', tint || '#fbf4ef', 3);
      text(c, title, w / 2, h / 2 + 3, `600 44px ${DISPLAY}`, '#fff6f2', 'center');
    });
    const tag = add(g, new T.PlaneGeometry(0.96, 0.18), print(label.tex, { depthTest: false }), 0, PH / 2 + 0.2, 0.01, false);
    tag.renderOrder = 5;
    care.add(g);
    return { g, tag, face: g.children[0].material };
  };
  const sheets = [
    sheet(art.carepath, 'Finished', '#eef8f5'),
    sheet(art.layout, 'Layout', 'rgba(94,28,52,.94)', '#f6c19c'),
    sheet(art.wireframe, 'Wireframe', 'rgba(36,15,23,.92)', '#f9a9c1'),
  ];

  /* ---------- the designer's cursor ---------- */
  const cursor = new T.Group();
  world.add(cursor);
  const arrow = new T.Shape();
  [
    [0, 0],
    [0, -1.42],
    [0.36, -1.1],
    [0.6, -1.62],
    [0.86, -1.5],
    [0.62, -1],
    [1.06, -0.96],
  ].forEach(([x, y], i) => (i ? arrow.lineTo(x, y) : arrow.moveTo(x, y)));
  arrow.closePath();
  const pointer = add(cursor, solid(arrow, 0.24, 0.06), gloss(ROSE));
  pointer.scale.setScalar(0.44);
  const nameTag = new T.Group();
  nameTag.position.set(0.74, -0.84, 0.02);
  nameTag.scale.setScalar(0.78);
  cursor.add(nameTag);
  add(nameTag, tile(0.92, 0.34, 0.1, 0.16), gloss(WINE));
  const meco = surface(368, 136, (g, w, h) => text(g, 'Meco', w / 2, h / 2 + 5, `600 78px ${DISPLAY}`, '#ffffff', 'center'));
  add(nameTag, new T.PlaneGeometry(0.92, 0.34), print(meco.tex), 0, 0, 0.056, false);

  /* ---------- props: act, position, turn, size, moment of arrival ---------- */
  const props = [];
  const prop = (act, x, y, z, turn = 0, size = 1, order = 0) => {
    const g = new T.Group();
    g.position.set(x, y, z);
    world.add(g);
    props.push({ g, act, x, y, z, turn, size, order, k: 0 });
    return g;
  };

  /* act 1: type, colour, a control and a vector path */
  const type = prop(0, 2.2, 1.25, 0.6, -0.38, 0.88, 1);
  add(type, tile(1.06, 1.06, 0.16, 0.22), gloss('#fbeee6'));
  add(type, new T.PlaneGeometry(1, 1), print(surface(256, 256, (g, w) => text(g, 'Aa', w / 2, 140, `600 142px ${DISPLAY}`, WINE, 'center')).tex), 0, 0, 0.086, false);

  const swatches = prop(0, -1.75, -1.62, 1.1, 0.35, 0.92, 2);
  [WINE, ROSE, PEACH, '#fbeee6'].forEach((c, i) => {
    const m = add(swatches, tile(0.46, 0.72, 0.1, 0.12), gloss(c), -0.42 + i * 0.3, Math.sin(i * 1.05) * 0.1, i * 0.13);
    m.rotation.z = 0.28 - i * 0.19;
  });

  const control = prop(0, 2.35, 0.2, 0.7, -0.4, 0.7, 3);
  add(control, tile(1.02, 0.5, 0.2, 0.249), gloss(ROSE));
  const knob = add(control, new T.SphereGeometry(0.2, 40, 28), gloss('#fffaf7'), 0.24, 0, 0.12);

  const path = prop(0, 0, 0, 0.7, 0, 1, 2);
  const line = new T.CubicBezierCurve3(new T.Vector3(-1.3, -2.05, 0.1), new T.Vector3(0, -2.75, 0.3), new T.Vector3(1.1, -1.5, 0.2), new T.Vector3(2.35, -2.05, 0));
  const lineMat = gloss(PEACH);
  const stroke = add(path, new T.TubeGeometry(line, 90, 0.028, 12), lineMat);
  [
    [line.v0, line.v1, 0.42],
    [line.v3, line.v2, 0.45],
  ].forEach(([end, handle, reach]) => {
    const tip = end.clone().lerp(handle, reach);
    add(path, new T.TubeGeometry(new T.LineCurve3(end, tip), 1, 0.01, 8), new T.MeshBasicMaterial({ color: ROSE }), 0, 0, 0, false);
    add(path, new RoundedBoxGeometry(0.13, 0.13, 0.13, 3, 0.025), gloss('#fffaf7')).position.copy(end);
    add(path, new T.SphereGeometry(0.062, 24, 16), gloss(ROSE)).position.copy(tip);
  });

  /* act 2: a ticket moving from new to resolved */
  const status = [
    ['New', '#f6c19c', '#3a1520'],
    ['In progress', '#f283a5', '#2b0f18'],
    ['Resolved', '#8fdcb9', '#0f2f22'],
  ].map(([label, color, ink], i) => {
    const g = prop(1, -2.05 + i * 0.3, 1.5 - i * 0.56, 0.8 + i * 0.25, 0.16, 0.88, i);
    add(g, tile(1.62, 0.46, 0.14, 0.2), gloss(color));
    add(g, new T.PlaneGeometry(1.62, 0.46), print(surface(648, 184, (c, w, h) => text(c, label, w / 2, h / 2 + 5, `600 82px ${DISPLAY}`, ink, 'center')).tex), 0, 0, 0.076, false);
    return g;
  });
  const done = prop(1, 1.95, 0.98, 1.05, -0.35, 1, 3);
  const disc = add(done, new T.CylinderGeometry(0.56, 0.56, 0.18, 64), gloss('#8fdcb9'));
  disc.rotation.x = Math.PI / 2;
  const tick = new T.Shape();
  [
    [-0.29, 0.02],
    [-0.19, 0.13],
    [-0.07, 0.01],
    [0.2, 0.28],
    [0.3, 0.17],
    [-0.07, -0.2],
  ].forEach(([x, y], i) => (i ? tick.lineTo(x, y) : tick.moveTo(x, y)));
  tick.closePath();
  add(done, solid(tick, 0.14, 0.03), gloss('#fffaf7'), 0, -0.03, 0.14);

  /* act 3: a question, an answer and a plan that grows */
  const bubble = (label, color, ink, x, y, z, turn, left, order) => {
    const g = prop(2, x, y, z, turn, 1, order),
      tail = new T.Shape(),
      s = left ? 1 : -1;
    tail.moveTo(-0.44 * s, -0.24);
    tail.lineTo(-0.5 * s, -0.56);
    tail.lineTo(-0.1 * s, -0.24);
    tail.closePath();
    const m = gloss(color);
    add(g, tile(1.42, 0.7, 0.18, 0.3), m);
    add(g, solid(tail, 0.16, 0.03), m);
    add(g, new T.PlaneGeometry(1.42, 0.7), print(surface(568, 280, (c, w, h) => text(c, label, w / 2, h / 2 + 6, `600 122px ${DISPLAY}`, ink, 'center')).tex), 0, 0, 0.096, false);
    return g;
  };
  bubble('Why?', '#fbeee6', WINE, -1.72, 1.42, 1, 0.3, true, 0);
  bubble('Like this', WINE, '#ffffff', 1.55, 1.12, 1.15, -0.25, false, 1);
  const plan = prop(2, 1.72, -1.5, 1, -0.3, 1, 2);
  add(plan, tile(1.7, 0.14, 0.62, 0.06), gloss('#fbeee6'), 0, -0.08, 0);
  const bars = ['#fbd9c2', PEACH, ROSE, WINE].map((c, i) => {
    const g = new RoundedBoxGeometry(0.28, 1, 0.28, 5, 0.06);
    g.translate(0, 0.5, 0);
    return add(plan, g, gloss(c), -0.57 + i * 0.38, 0, 0);
  });

  function setTheme(isLight) {
    light = isLight;
    frameMat.color.set(light ? '#e9cfd6' : '#8b5e6c');
    lineMat.color.set(light ? '#a04a2c' : PEACH);
    fill.intensity = light ? 1.7 : 0.8;
    sun.intensity = light ? 2.6 : 2.2;
    shade.opacity = light ? 0.16 : 0.24;
    request();
  }

  /* ---------- motion ---------- */
  const st = { q: 0, tq: 0, b: reduced ? 1 : 0, tb: reduced ? 1 : 0, px: 0, py: 0, tpx: 0, tpy: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, drag: null, idle: 0, act: 0 };
  const poses = Object.keys(PLACES).map((name, i) => ({ g: screens[name], places: PLACES[name], i, at: PLACES[name][0].slice() })),
    aim = CURSOR[0].slice();
  let apart = 1,
    raf = 0,
    last = 0,
    running = false,
    ratio = Math.min(window.devicePixelRatio || 1, phone ? 1.5 : 1.75),
    slow = 0,
    vw = 1,
    vh = 1,
    lost = false;

  function resize() {
    vw = canvas.clientWidth || 1;
    vh = canvas.clientHeight || 1;
    renderer.setPixelRatio(ratio);
    renderer.setSize(vw, vh, false);
    camera.aspect = vw / vh;
    /* beside the copy on wide screens, below it on narrow ones */
    const wide = vw > 1040;
    camera.setViewOffset(vw, vh, wide ? -vw * 0.2 : 0, wide ? 0 : -vh * 0.17, vw, vh);
    camera.updateProjectionMatrix();
    request();
  }
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016,
      gap = now - last;
    last = now;
    const t = reduced ? 1.2 : now / 1000,
      sway = reduced ? 0 : 1;
    /* a device that struggles gets fewer pixels */
    if (running && gap < 400) {
      slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && ratio > 0.8) {
        slow = 0;
        ratio *= 0.78;
        resize();
      }
    }
    const ease = (k) => (reduced ? 1e3 : k);
    st.q = damp(st.q, st.tq, ease(5), dt);
    st.b = Math.abs(st.tb - st.b) < 0.002 ? st.tb : damp(st.b, st.tb, ease(6), dt);
    st.px = damp(st.px, st.tpx, 4, dt);
    st.py = damp(st.py, st.tpy, 4, dt);
    if (!st.drag) {
      st.idle += dt;
      st.yaw += st.vy * dt;
      st.pitch += st.vp * dt;
      st.vy = damp(st.vy, 0, 3, dt);
      st.vp = damp(st.vp, 0, 3, dt);
      if (st.idle > 1.6) {
        st.yaw = damp(st.yaw, Math.round(st.yaw / TAU) * TAU, 1.6, dt);
        st.pitch = damp(st.pitch, 0, 1.6, dt);
      }
    }
    const narrow = vw <= 1040,
      yaw = mix(0.2, -0.12, st.q) + st.yaw + sway * (st.px * 0.16 + Math.sin(t * 0.4) * 0.03),
      pitch = clamp(0.06 + st.pitch - sway * (st.py * 0.1 + Math.sin(t * 0.55) * 0.012), -0.6, 1.2),
      dist = 11.2 * (narrow ? clamp(2.35 - camera.aspect * 1.15, 1.2, 1.95) : clamp(1.75 / camera.aspect, 1, 1.4));
    camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(0, 0, 0);

    /* screens fly between their places; on arrival and exit they come from and return to deep space */
    poses.forEach((p) => {
      const to = p.places[st.act],
        here = spring((st.b - p.i * 0.08) / 0.62);
      p.at.forEach((v, n) => (p.at[n] = damp(v, to[n], ease(3.4 - p.i * 0.25), dt)));
      const [x, y, z, turn, tilt, size] = p.at,
        out = 1 - here;
      p.g.visible = st.b > p.i * 0.08 + 0.01;
      p.g.position.set(x * (1 + out * 0.9), y * (1 + out * 0.9) + sway * Math.sin(t * 0.8 + p.i * 1.7) * 0.05, z - out * 4);
      p.g.rotation.set(tilt + sway * Math.sin(t * 0.6 + p.i) * 0.015, turn + out * 1.4, sway * Math.sin(t * 0.5 + p.i * 2) * 0.012);
      p.g.scale.setScalar(Math.max(0.001, size * clamp(here, 0, 1.1)));
      /* make room for the fanned layers */
      if (p.g === care) p.g.position.x += apart * 1.02 * clamp(here);
    });

    /* wireframe, layout and finished screen come together as the first act is scrolled */
    apart = damp(apart, st.act === 0 ? 1 - smooth((st.q - 0.24) / 0.16) : 0, ease(4), dt);
    sheets.forEach(({ g, tag, face }, i) => {
      if (i) face.opacity = smooth(apart / 0.45);
      g.position.set(i * apart * -1.12, 0, 0.1 + i * (0.012 + apart * 0.36));
      g.visible = i === 0 || apart > 0.03;
      tag.material.opacity = smooth((apart - 0.35) / 0.35);
      tag.visible = apart > 0.36;
    });

    CURSOR[st.act].forEach((v, n) => (aim[n] = damp(aim[n], v, ease(3), dt)));
    const c = spring((st.b - 0.5) / 0.5);
    cursor.visible = st.b > 0.51;
    cursor.scale.setScalar(Math.max(0.001, c));
    cursor.position.set(aim[0] + sway * Math.sin(t * 0.7) * 0.09, aim[1] + sway * Math.cos(t * 0.9) * 0.07, aim[2]);
    cursor.rotation.set(sway * Math.sin(t * 0.8) * 0.06, -0.28 + sway * Math.sin(t * 0.6) * 0.12, 0.06);

    props.forEach((p, i) => {
      const on = p.act === st.act && st.b > 0.55 + p.order * 0.08;
      p.k = reduced ? +on : clamp(p.k + (on ? dt / 0.75 : -dt / 0.35));
      const k = on ? spring(p.k) : smooth(p.k);
      p.g.visible = p.k > 0.01;
      p.g.scale.setScalar(Math.max(0.001, p.size * k));
      p.g.position.set(p.x * mix(0.55, 1, k), p.y * mix(0.55, 1, k) + sway * Math.sin(t * 1.1 + i * 1.3) * 0.05, p.z);
      p.g.rotation.set(sway * Math.sin(t * 0.9 + i) * 0.06, p.turn + (1 - k) * 1.6 + sway * Math.sin(t * 0.7 + i * 1.9) * 0.1, 0);
    });
    stroke.geometry.setDrawRange(0, Math.floor(90 * smooth(props[3].k * 1.2 - 0.2)) * 72);
    knob.position.x = 0.25 * (reduced ? 1 : clamp(Math.sin(t * 1.3) * 3, -1, 1));
    status.forEach((g, i) => {
      if (sway) g.position.z += smooth(1 - Math.abs(((t * 0.7) % 3) - i - 0.5) * 1.6) * 0.28;
    });
    bars.forEach((m, i) => {
      m.scale.y = 0.24 + i * 0.27 + sway * Math.sin(t * 1.5 + i * 0.8) * 0.05;
    });
    renderer.render(scene, camera);
    if (running && !reduced) raf = requestAnimationFrame(frame);
  }
  function request() {
    if (!raf && !lost) raf = requestAnimationFrame(frame);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    lost = true;
    running = false;
    cancelAnimationFrame(raf);
    if (onLost) onLost();
  });

  const api = {
    progress(q) {
      st.tq = clamp(q);
      if (reduced) request();
    },
    /* 0 = nothing there, 1 = everything in place */
    build(b) {
      if (!reduced) st.tb = clamp(b);
    },
    act(i) {
      st.act = i;
      if (reduced) request();
    },
    pointer(x, y) {
      st.tpx = x;
      st.tpy = y;
    },
    dragStart(x, y) {
      st.drag = { x, y, t: performance.now() };
      st.vy = st.vp = 0;
    },
    dragMove(x, y) {
      const d = st.drag;
      if (!d) return;
      const n = performance.now(),
        dt = Math.max(8, n - d.t) / 1000,
        dx = (-(x - d.x) / vw) * 5.2,
        dy = ((y - d.y) / vh) * 2.4;
      st.yaw += dx;
      st.pitch = clamp(st.pitch + dy, -0.6, 1);
      st.vy = clamp(dx / dt, -5, 5);
      st.vp = clamp(dy / dt, -2, 2);
      d.x = x;
      d.y = y;
      d.t = n;
      st.idle = 0;
      if (reduced) request();
    },
    dragEnd() {
      st.drag = null;
      st.idle = 0;
      if (reduced) st.vy = st.vp = 0;
    },
    turn(dx, dy) {
      st.vy = dx * 2.4;
      st.vp = dy * 1.4;
      st.idle = 0;
      if (reduced) {
        st.yaw += dx * 0.35;
        st.pitch = clamp(st.pitch + dy * 0.2, -0.6, 1);
        st.vy = st.vp = 0;
        request();
      }
    },
    play() {
      if (running || lost) return;
      running = true;
      last = 0;
      request();
    },
    pause() {
      running = false;
      cancelAnimationFrame(raf);
      raf = 0;
    },
    setTheme,
    resize,
  };
  setTheme(light);
  resize();
  return api;
}
