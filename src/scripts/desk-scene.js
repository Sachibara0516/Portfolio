/* 3D desk: one laptop, three disciplines. Loaded only when the stage section comes near.
   The camera path is driven by scroll, the pointer adds parallax and a drag looks around. */
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const TAU = Math.PI * 2;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));
const DISPLAY = '"Chakra Petch",system-ui,sans-serif',
  MONO = '"Red Hat Mono",ui-monospace,monospace';
const ROSE = '#f283a5',
  PEACH = '#f6c19c';

/* camera stops: at = scroll position, yaw/pitch in radians, d = distance, x/y/z = look-at point */
const PATH = [
  { at: 0, yaw: 0.34, pitch: 1.22, d: 10.6, x: 0.55, y: 0, z: 0, lid: 0, roll: -0.1 },
  { at: 0.22, yaw: 0.66, pitch: 0.46, d: 9.9, x: 1.35, y: 0.55, z: -0.35, lid: 1, roll: 0 },
  { at: 0.37, yaw: 0.4, pitch: 0.34, d: 9.5, x: 1.5, y: 0.62, z: -0.35, lid: 1, roll: 0 },
  { at: 0.56, yaw: -0.66, pitch: 0.52, d: 9.9, x: -1.35, y: 0.72, z: 0.1, lid: 1, roll: 0.015 },
  { at: 0.7, yaw: -0.4, pitch: 0.3, d: 9.5, x: -1.5, y: 0.8, z: 0.1, lid: 1, roll: 0 },
  { at: 0.88, yaw: 0.34, pitch: 0.66, d: 10.1, x: 1.4, y: 0.55, z: 0.55, lid: 1, roll: -0.015 },
  { at: 1, yaw: 0.08, pitch: 0.4, d: 9.6, x: 1.65, y: 0.7, z: 0.5, lid: 1, roll: 0 },
];
const ACTS = [0.3, 0.63, 0.95];

function cameraAt(q) {
  let i = 0;
  while (i < PATH.length - 2 && q > PATH[i + 1].at) i++;
  const a = PATH[i],
    b = PATH[i + 1],
    t = smooth((q - a.at) / (b.at - a.at)),
    o = {};
  for (const k of ['yaw', 'pitch', 'd', 'x', 'y', 'z', 'lid', 'roll']) o[k] = mix(a[k], b[k], t);
  return o;
}

/* ---------- canvas textures ---------- */
function surface(w, h, paint) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  if (paint) paint(g, w, h);
  const tex = new T.CanvasTexture(c);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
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

function keyboard(g, w, h) {
  g.fillStyle = '#130e10';
  g.fillRect(0, 0, w, h);
  const rows = [
    ['esc', ...'1234567890-='.split(''), 'del'],
    ['tab', ...'QWERTYUIOP[]'.split(''), '\\'],
    ['caps', ..."ASDFGHJKL;'".split(''), 'return'],
    ['shift', ...'ZXCVBNM,./'.split(''), 'shift'],
    ['fn', 'ctrl', 'alt', '', 'alt', '◂', '▴', '▸'],
  ];
  const wide = { tab: 1.4, del: 1.5, caps: 1.7, return: 1.9, shift: 2.2, '': 6, ctrl: 1.2, alt: 1.2 },
    gap = 9,
    kh = (h - gap * 6) / 5;
  rows.forEach((row, r) => {
    const units = row.reduce((s, k) => s + (wide[k] || 1), 0),
      u = (w - gap * (row.length + 1)) / units;
    let x = gap;
    row.forEach((k) => {
      const kw = u * (wide[k] || 1),
        y = gap + r * (kh + gap);
      box(g, x, y, kw, kh, 9, '#281f22', '#3b3033', 2);
      if (k) text(g, k, x + kw / 2, y + kh / 2, `500 ${k.length > 1 ? 17 : 25}px ${MONO}`, k === 'return' || k === 'esc' ? PEACH : '#d2a5b3', 'center');
      x += kw + gap;
    });
  });
}

function deskMat(light) {
  return (g, w, h) => {
    g.fillStyle = light ? '#e3dadd' : '#191315';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = light ? 'rgba(194,51,94,.13)' : 'rgba(236,98,140,.1)';
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 64) {
      g.beginPath();
      g.moveTo(x, 0);
      g.lineTo(x, h);
      g.stroke();
    }
    for (let y = 0; y <= h; y += 64) {
      g.beginPath();
      g.moveTo(0, y);
      g.lineTo(w, y);
      g.stroke();
    }
    /* circuit traces */
    g.strokeStyle = light ? 'rgba(194,51,94,.4)' : 'rgba(243,156,106,.32)';
    g.fillStyle = g.strokeStyle;
    g.lineWidth = 4;
    [
      [
        [60, 900],
        [320, 900],
        [448, 772],
        [448, 620],
      ],
      [
        [1480, 130],
        [1216, 130],
        [1100, 246],
        [980, 246],
      ],
      [
        [1476, 880],
        [1300, 880],
        [1180, 760],
      ],
      [
        [70, 130],
        [260, 130],
        [350, 220],
      ],
    ].forEach((p) => {
      g.beginPath();
      p.forEach((q, i) => (i ? g.lineTo(...q) : g.moveTo(...q)));
      g.stroke();
      [p[0], p[p.length - 1]].forEach((q) => {
        g.beginPath();
        g.arc(q[0], q[1], 10, 0, TAU);
        g.fill();
      });
    });
    text(g, 'MECO BUENDIA', 76, h - 46, `600 34px ${DISPLAY}`, light ? 'rgba(73,27,41,.5)' : 'rgba(249,206,219,.36)');
  };
}

/* ---------- what the laptop shows in each act ---------- */
const NODES = {
  net: [90, 250, 'WAN'],
  fw: [240, 250, 'Firewall'],
  core: [410, 250, 'Core'],
  a: [585, 130, 'Office'],
  b: [585, 250, 'Servers'],
  c: [585, 370, 'Wi-Fi'],
};
const LINKS = [
  ['net', 'fw'],
  ['fw', 'core'],
  ['core', 'a'],
  ['core', 'b'],
  ['core', 'c'],
];
function windowBar(g, title, w) {
  ['#ff6b5e', '#f5bc39', ROSE].forEach((c, i) => {
    g.beginPath();
    g.arc(26 + i * 22, 26, 6.5, 0, TAU);
    g.fillStyle = c;
    g.fill();
  });
  text(g, title, w - 24, 27, `500 16px ${MONO}`, '#a18990', 'right');
}
function screenNetwork(g, w, h, t) {
  windowBar(g, 'network — topology', w);
  LINKS.forEach(([p, q], i) => {
    const a = NODES[p],
      b = NODES[q];
    g.strokeStyle = 'rgba(243,156,106,.38)';
    g.lineWidth = 3;
    g.beginPath();
    g.moveTo(a[0], a[1]);
    g.lineTo(b[0], b[1]);
    g.stroke();
    for (let n = 0; n < 2; n++) {
      const k = (t * 0.45 + i * 0.23 + n * 0.5) % 1,
        dir = n ? 1 - k : k;
      g.beginPath();
      g.arc(mix(a[0], b[0], dir), mix(a[1], b[1], dir), 5, 0, TAU);
      g.fillStyle = n ? ROSE : PEACH;
      g.fill();
    }
  });
  Object.values(NODES).forEach(([x, y, label], i) => {
    box(g, x - 52, y - 28, 104, 56, 13, '#321820', i === 2 ? PEACH : '#753d4e', i === 2 ? 3 : 2);
    text(g, label, x + 4, y, `600 17px ${DISPLAY}`, '#f8ecf0', 'center');
    g.beginPath();
    g.arc(x - 41, y - 17, 4.5, 0, TAU);
    g.fillStyle = Math.sin(t * 3 + i * 1.7) > -0.4 ? '#59e3a7' : '#1f5c4a';
    g.fill();
  });
  box(g, 34, 428, w - 68, 50, 10, 'rgba(22,12,15,.9)', '#482731');
  const cmd = '$ ping gateway → firewall → core → servers';
  text(g, cmd.slice(0, Math.floor((t * 14) % (cmd.length + 26))), 52, 454, `500 18px ${MONO}`, '#f4aac0');
}
/* a design canvas: components on the left, the screen they build on the right */
function screenDesign(g, w, h, t) {
  windowBar(g, 'design — components + preview', w);
  box(g, 24, 52, 196, 426, 12, '#1c0f14', '#4a2934');
  const parts = ['Button', 'Field', 'Card', 'Status'],
    cycle = (t * 0.55) % 6;
  text(g, 'Components', 44, 82, `600 17px ${DISPLAY}`, '#f8ecf0');
  parts.forEach((p, i) => {
    const y = 108 + i * 88,
      hot = cycle >= i && cycle < i + 1;
    box(g, 42, y, 160, 74, 12, hot ? '#5a2438' : '#2b161e', hot ? PEACH : '#633543', hot ? 3 : 2);
    text(g, p, 58, y + 20, `500 14px ${MONO}`, '#f4aac0');
    if (i === 0) box(g, 58, y + 36, 84, 24, 12, ROSE);
    if (i === 1) box(g, 58, y + 36, 126, 24, 7, '#fbf4ef', '#d9b9a8');
    if (i === 2) {
      box(g, 58, y + 34, 126, 30, 7, '#fbf4ef');
      box(g, 66, y + 42, 56, 6, 3, '#8e1f47');
      box(g, 66, y + 52, 90, 5, 3, '#dcc8c4');
    }
    if (i === 3) {
      box(g, 58, y + 38, 58, 20, 10, '#59e3a7');
      box(g, 124, y + 38, 58, 20, 10, '#f5bc39');
    }
  });
  box(g, 244, 52, w - 268, 426, 14, '#fbf4ef');
  const show = (i) => smooth(cycle * 1.4 - i * 0.9),
    at = (i, draw) => {
      const k = show(i);
      g.save();
      g.globalAlpha = k;
      g.translate(0, (1 - k) * 22);
      draw();
      g.restore();
    };
  text(g, 'What can we help with?', 272, 92, `600 27px ${DISPLAY}`, '#3a1520');
  text(g, 'Step 1 of 3', 272, 122, `500 15px ${MONO}`, '#8a5a62');
  at(1, () => box(g, 272, 142, w - 324, 40, 10, '#ffffff', '#dcc8c4'));
  for (let i = 0; i < 4; i++)
    at(2 + i * 0.2, () => {
      const x = 272 + (i % 2) * 242,
        y = 198 + Math.floor(i / 2) * 96,
        on = i === 0;
      box(g, x, y, 230, 84, 12, on ? '#fbe0e8' : '#ffffff', on ? '#8e1f47' : '#dcc8c4', on ? 4 : 2);
      box(g, x + 18, y + 22, 104, 12, 6, on ? '#8e1f47' : '#b98a92');
      box(g, x + 18, y + 48, 170, 8, 4, '#dcc8c4');
    });
  at(3, () => {
    box(g, 584, 402, 168, 52, 26, '#8e1f47');
    text(g, 'Continue', 668, 429, `600 20px ${DISPLAY}`, '#ffffff', 'center');
  });
}
/* explaining: a question, a plain answer, and a plan the numbers add up in */
function screenExplain(g, w, h, t) {
  windowBar(g, 'explain — one step at a time', w);
  const step = (t * 0.5) % 6,
    on = (i) => smooth(step * 1.6 - i);
  const say = (i, x, y, bw, mine, lines) => {
    const k = on(i);
    g.save();
    g.globalAlpha = k;
    g.translate(0, (1 - k) * 16);
    box(g, x, y, bw, 30 + lines.length * 26, 18, mine ? '#8e1f47' : '#2f1820', mine ? ROSE : '#6b3a49', 2);
    lines.forEach((s, n) => text(g, s, x + 20, y + 28 + n * 26, `500 18px ${MONO}`, '#f8ecf0'));
    g.restore();
  };
  say(0, 30, 62, 300, false, ['What does “essentials”', 'mean?']);
  say(1.4, 74, 160, 336, true, ['The things you pay for', 'every month, first.']);
  say(2.8, 30, 258, 300, false, ['Like rent and food?']);
  say(4, 74, 330, 336, true, ['Exactly. Then goals,', 'then everything else.']);
  box(g, 440, 62, w - 470, 414, 16, '#fbf4ef');
  text(g, 'A sample month', 466, 98, `600 23px ${DISPLAY}`, '#3a1520');
  [
    ['Essentials', 50, '#8e1f47'],
    ['Goals', 30, '#d9688b'],
    ['Flexible', 20, '#e6a173'],
  ].forEach(([label, share, c], i) => {
    const y = 146 + i * 104,
      k = on(1.6 + i * 1.3);
    text(g, label, 466, y, `600 19px ${DISPLAY}`, '#3a1520');
    text(g, Math.round(share * k) + '%', w - 56, y, `500 18px ${MONO}`, '#6f3d48', 'right');
    box(g, 466, y + 20, w - 522, 26, 13, '#efdcd3');
    if (k > 0.02) box(g, 466, y + 20, Math.max(26, (((w - 522) * share) / 50) * k), 26, 13, c);
  });
}
const SCREENS = [screenNetwork, screenDesign, screenExplain];

/* ---------- scene ---------- */
/* ---------- assembly: the scene arrives and leaves as blocks that spread out from the laptop ---------- */
function assemble(scene) {
  const uniforms = { uBuild: { value: 0 }, uEdge: { value: new T.Color(PEACH) }, uEdgeAlt: { value: new T.Color(ROSE) } };
  const patch = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vBuild;').replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      vec4 buildAt = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        buildAt = instanceMatrix * buildAt;
      #endif
      vBuild = (modelMatrix * buildAt).xyz;`,
    );
    /* each block has its own moment: nearer the laptop is earlier, with a little chance mixed in */
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vBuild;\nuniform float uBuild;\nuniform vec3 uEdge;\nuniform vec3 uEdgeAlt;')
      .replace(
        '#include <clipping_planes_fragment>',
        `#include <clipping_planes_fragment>
        vec3 cell = floor(vBuild * 2.6 + vec3(0.0, 0.37, 0.0));
        float chance = fract(sin(dot(cell, vec3(12.99, 78.23, 37.72))) * 43758.55);
        float age = uBuild * 1.16 - min(length(vBuild.xz) / 6.5, 1.0) * 0.72 - chance * 0.28;
        if (age < 0.0) discard;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `#include <opaque_fragment>
        gl_FragColor.rgb = mix(gl_FragColor.rgb, chance > 0.4 ? uEdgeAlt : uEdge, (1.0 - smoothstep(0.0, 0.14, age)) * 0.85);`,
      );
  };
  scene.traverse((o) => {
    if (o.material) o.material.onBeforeCompile = patch;
  });
  return uniforms;
}

export function createDesk(canvas, { reduced = false, phone = false, light = false, onLost } = {}) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: !phone, powerPreference: 'high-performance' });
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(32, 1, 0.1, 60),
    world = new T.Group();
  scene.add(world);

  /* soft studio reflections */
  const studio = new T.Scene(),
    shell = new T.Mesh(new T.BoxGeometry(20, 12, 20), new T.MeshBasicMaterial({ color: '#150e10', side: T.BackSide }));
  studio.add(shell);
  [
    ['#ffffff', 5, 7, 2, 0, 5.8, 0],
    ['#f088a7', 4, 0.2, 7, -9.5, 1, 1],
    ['#f5af87', 3, 0.2, 5, 9.5, 2, -3],
  ].forEach(([c, k, w, d, x, y, z]) => {
    const m = new T.Mesh(new T.BoxGeometry(w, y > 5 ? 0.2 : 3, d), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z);
    studio.add(m);
  });
  const pm = new T.PMREMGenerator(renderer),
    env = pm.fromScene(studio, 0.04);
  scene.environment = env.texture;
  pm.dispose();

  const sun = new T.DirectionalLight('#ffffff', 2.4);
  sun.position.set(3.5, 8, 4);
  sun.castShadow = true;
  sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -6.5, right: 6.5, top: 5.5, bottom: -5.5, near: 1, far: 18 });
  sun.shadow.bias = -0.0006;
  sun.shadow.radius = 5;
  scene.add(sun);
  const fill = new T.HemisphereLight('#f4aac0', '#150d0f', 0.7),
    rim = new T.PointLight(ROSE, 14, 9, 1.8);
  rim.position.set(-3.4, 2.6, -2.6);
  scene.add(fill, rim);

  const std = (o) => new T.MeshStandardMaterial(o);
  const add = (parent, geo, mat, x = 0, y = 0, z = 0, cast = true) => {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };
  const round = (w, h, d, r) => new RoundedBoxGeometry(w, h, d, 4, r);
  const flat = (w, h) => {
    const g = new T.PlaneGeometry(w, h);
    g.rotateX(-Math.PI / 2);
    return g;
  };
  const glow = (c) => new T.MeshBasicMaterial({ color: c, toneMapped: false });

  /* desk mat */
  const matPaint = { dark: surface(1536, 1024, deskMat(false)), light: surface(1536, 1024, deskMat(true)) };
  const edge = std({ roughness: 0.9 }),
    matTop = std({ roughness: 0.86, metalness: 0 });
  add(world, round(10.4, 0.1, 6.9, 0.05), edge, 0, -0.056, 0, false);
  add(world, flat(10.2, 6.7), matTop, 0, -0.003, 0, false);

  /* laptop */
  const W = 3.5,
    D = 2.35,
    laptop = new T.Group();
  world.add(laptop);
  const metal = std({ metalness: 0.82, roughness: 0.34 });
  add(laptop, round(W, 0.13, D, 0.06), metal, 0, 0.067, 0);
  const keysTex = surface(1024, 420, keyboard).tex;
  add(
    laptop,
    flat(W * 0.9, D * 0.46),
    std({ map: keysTex, roughness: 0.65, emissive: '#ffffff', emissiveMap: keysTex, emissiveIntensity: 0.28 }),
    0,
    0.134,
    -0.29,
    false,
  );
  const padMat = std({ metalness: 0.5, roughness: 0.42 });
  add(laptop, round(1.24, 0.012, 0.72, 0.005), padMat, 0, 0.131, 0.7, false);
  const hinge = new T.Group();
  hinge.position.set(0, 0.13, -D / 2 + 0.03);
  laptop.add(hinge);
  const lid = new T.Group();
  hinge.add(lid);
  add(lid, round(W, 0.075, D, 0.035), metal, 0, 0.04, D / 2 - 0.02);
  add(lid, flat(W * 0.965, D * 0.955), std({ color: '#0a0607', roughness: 0.3 }), 0, 0.0005, D / 2 - 0.02, false).rotation.x = Math.PI;
  const screen = surface(800, 500),
    screenMat = new T.MeshBasicMaterial({ map: screen.tex, toneMapped: false });
  const face = add(lid, flat(W * 0.925, W * 0.925 * 0.625), screenMat, 0, -0.003, D / 2 - 0.02, false);
  face.rotation.x = Math.PI;
  face.scale.set(1, 1, 1);
  const badge = surface(256, 256, (g) => {
    g.beginPath();
    g.arc(128, 128, 126, 0, TAU);
    g.fillStyle = ROSE;
    g.fill();
    text(g, 'MB', 128, 136, `700 118px ${DISPLAY}`, '#1c0d12', 'center');
  });
  const logo = add(lid, flat(0.52, 0.52), new T.MeshBasicMaterial({ map: badge.tex, transparent: true, toneMapped: false }), 0, 0.0795, D / 2 - 0.02, false);
  logo.renderOrder = 1;
  const screenLight = new T.PointLight('#f39bb6', 0, 5, 1.6);
  screenLight.position.set(0, 0.9, 0.5);
  laptop.add(screenLight);

  const dark = std({ color: '#2b1f23', metalness: 0.55, roughness: 0.42 });

  /* act 1 — network: switch, router, cables with traffic */
  const net = new T.Group();
  net.position.set(3.05, 0, -1.55);
  net.rotation.y = -0.34;
  world.add(net);
  const unit = (y, label) => {
    add(net, round(2.35, 0.36, 1.05, 0.045), dark, 0, y + 0.18, 0);
    const front = surface(940, 144, (g, w, h) => {
      g.fillStyle = '#211619';
      g.fillRect(0, 0, w, h);
      text(g, label, 26, 72, `600 30px ${DISPLAY}`, '#eab1c2');
      for (let i = 0; i < 12; i++) {
        const x = 318 + (i % 6) * 98,
          yy = 16 + Math.floor(i / 6) * 60;
        box(g, x, yy, 72, 50, 6, '#0a0607', '#60474e', 3);
        g.fillStyle = '#c9a24a';
        for (let k = 0; k < 6; k++) g.fillRect(x + 14 + k * 8, yy + 5, 4, 12);
      }
    });
    const f = add(net, new T.PlaneGeometry(2.3, 0.352), std({ map: front.tex, roughness: 0.5 }), 0, y + 0.18, 0.527, false);
    f.castShadow = false;
  };
  unit(0, 'SWITCH');
  unit(0.4, 'FIREWALL');
  const leds = [];
  for (let u = 0; u < 2; u++)
    for (let i = 0; i < 12; i++)
      leds.push(
        add(
          net,
          new T.BoxGeometry(0.036, 0.02, 0.012),
          glow(i % 3 ? '#59e3a7' : PEACH),
          -0.215 + (i % 6) * 0.24,
          u * 0.4 + (i < 6 ? 0.325 : 0.178),
          0.531,
          false,
        ),
      );
  const router = new T.Group();
  router.position.set(0.35, 0.77, 0);
  net.add(router);
  add(router, round(1.25, 0.15, 0.72, 0.06), std({ color: '#403135', metalness: 0.3, roughness: 0.5 }), 0, 0.075, 0);
  [-0.48, 0, 0.48].forEach((x, i) => {
    const a = add(router, new T.CylinderGeometry(0.026, 0.034, 0.86, 12), dark, x, 0.52, -0.3);
    a.rotation.z = (1 - i) * 0.24;
  });
  const waves = [0, 1, 2].map((i) => {
    const g = new T.BufferGeometry(),
      p = [];
    for (let k = 0; k < 28; k++)
      for (const n of [k, k + 1]) {
        const a = Math.PI * (0.22 + (0.56 * n) / 28),
          r = 0.34 + i * 0.22;
        p.push(Math.cos(a) * r, Math.sin(a) * r, 0);
      }
    g.setAttribute('position', new T.Float32BufferAttribute(p, 3));
    const m = new T.LineSegments(g, new T.LineBasicMaterial({ color: PEACH, transparent: true }));
    m.position.set(0, 0.8, -0.3);
    router.add(m);
    return m;
  });
  const curve = (pts) => new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)));
  const cables = [
    curve([
      [2.72, 0.1, -0.93],
      [2.55, 0.06, -0.35],
      [2.2, 0.05, 0.15],
      [1.98, 0.07, 0.1],
      [1.77, 0.07, 0.02],
    ]),
    curve([
      [3.25, 0.1, -0.75],
      [3.5, 0.05, -0.1],
      [3.8, 0.05, 0.3],
      [3.75, 0.06, 0.8],
      [3.35, 0.08, 1.25],
    ]),
    curve([
      [2.0, 0.1, -1.32],
      [1.4, 0.05, -1.75],
      [-0.4, 0.05, -2.05],
      [-1.9, 0.05, -1.85],
      [-2.55, 0.08, -1.15],
    ]),
  ];
  const wires = ['#be4166', '#b35f2e', '#be4166'];
  const tubes = cables.map((c, i) => add(world, new T.TubeGeometry(c, 60, 0.032, 10), std({ color: wires[i], roughness: 0.5 })));
  const packets = [];
  cables.forEach((c) => {
    for (let k = 0; k < 3; k++) {
      const m = add(world, new T.SphereGeometry(0.052, 12, 10), glow(k % 2 ? '#ffffff' : PEACH), 0, 0, 0, false);
      m.receiveShadow = false;
      packets.push({ m, c, o: k / 3 });
    }
  });

  /* act 2 — design: research, wireframe and interface layers that separate */
  const stack = new T.Group();
  stack.position.set(-3.05, 0, -0.45);
  stack.rotation.y = 0.42;
  world.add(stack);
  add(stack, new T.CylinderGeometry(1.02, 1.1, 0.13, 48), dark, 0, 0.065, 0);
  const ringMesh = add(stack, new T.CylinderGeometry(0.9, 0.9, 0.02, 48), glow(ROSE), 0, 0.135, 0, false);
  const layer = (title, sub, paint) => {
    const s = surface(640, 440, (g, w, h) => {
      box(g, 6, 6, w - 12, h - 12, 44, 'rgba(61,22,33,.93)', PEACH, 7);
      text(g, title, 46, 74, `600 60px ${DISPLAY}`, '#ffffff');
      text(g, sub, 48, 128, `500 28px ${MONO}`, '#f4aac0');
      paint(g);
    });
    const grp = new T.Group();
    stack.add(grp);
    add(grp, round(1.78, 0.07, 1.22, 0.034), std({ color: '#833049', metalness: 0.2, roughness: 0.25, transparent: true, opacity: 0.85 }), 0, 0, 0);
    add(grp, flat(1.74, 1.19), new T.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false }), 0, 0.038, 0, false);
    return grp;
  };
  const layers = [
    layer('Research', 'who is stuck, and where', (g) => {
      for (let i = 0; i < 3; i++) {
        box(g, 46 + i * 188, 172, 170, 212, 16, ['#f6c19c', '#f4aac0', '#f283a5'][i]);
        for (let k = 0; k < 3; k++) box(g, 66 + i * 188, 200 + k * 34, 128 - k * 26, 12, 6, 'rgba(58,21,32,.55)');
      }
    }),
    layer('Wireframe', 'order before colour', (g) => {
      g.setLineDash([14, 10]);
      box(g, 46, 172, 548, 54, 12, null, '#f4aac0', 5);
      box(g, 46, 246, 262, 138, 16, null, '#f4aac0', 5);
      box(g, 332, 246, 262, 138, 16, null, '#f4aac0', 5);
      g.setLineDash([]);
    }),
    layer('Interface', 'clear, tested, usable', (g) => {
      box(g, 46, 170, 548, 44, 12, 'rgba(255,255,255,.22)');
      for (let i = 0; i < 3; i++) box(g, 46 + i * 188, 236, 170, 148, 16, i === 1 ? ROSE : 'rgba(255,255,255,.22)');
    }),
  ];

  /* act 3 — explaining: a stack of books, a plan that grows and a conversation above it */
  const talk = new T.Group();
  talk.position.set(2.8, 0, 1.55);
  talk.rotation.y = -0.3;
  world.add(talk);
  const paper = std({ color: '#fbf4ef', roughness: 0.8 });
  [
    ['#8e1f47', 1.9, 1.4, 0.06],
    ['#f6c19c', 1.74, 1.28, -0.1],
    ['#c14a70', 1.6, 1.2, 0.08],
  ].forEach(([c, w, d, turn], i) => {
    const book = new T.Group();
    book.position.y = i * 0.2;
    book.rotation.y = turn;
    talk.add(book);
    add(book, round(w - 0.06, 0.14, d - 0.06, 0.01), paper, 0.02, 0.1, 0);
    const cover = std({ color: c, roughness: 0.55 });
    add(book, round(w, 0.025, d, 0.01), cover, 0, 0.02, 0);
    add(book, round(w, 0.025, d, 0.01), cover, 0, 0.182, 0);
    add(book, round(0.04, 0.185, d, 0.015), cover, -w / 2 + 0.01, 0.1, 0);
  });
  const bars = ['#f6c19c', '#f4aac0', '#f283a5', '#8e1f47'].map((c, i) => {
    const g = round(0.2, 1, 0.2, 0.03);
    g.translate(0, 0.5, 0);
    return add(talk, g, std({ color: c, roughness: 0.35, emissive: c, emissiveIntensity: 0.25 }), -0.45 + i * 0.3, 0.6, 0.2);
  });
  const bubble = (label, fillColor, ink, tail) => {
    const s = surface(512, 320, (g) => {
      g.beginPath();
      g.moveTo(tail, 230);
      g.lineTo(tail + 10, 306);
      g.lineTo(tail + 84, 230);
      g.fillStyle = fillColor;
      g.fill();
      box(g, 8, 8, 496, 236, 72, fillColor);
      text(g, label, 256, 134, `600 112px ${DISPLAY}`, ink, 'center');
    });
    const m = add(
      talk,
      new T.PlaneGeometry(1, 0.625),
      new T.MeshBasicMaterial({ map: s.tex, transparent: true, toneMapped: false, side: T.DoubleSide, depthWrite: false }),
      0,
      0,
      0,
      false,
    );
    m.receiveShadow = false;
    return m;
  };
  const ask = bubble('Why?', '#fbf4ef', '#8e1f47', 90),
    answer = bubble('Aa', '#8e1f47', '#ffffff', 330);
  const blocks = assemble(scene);

  function setTheme(isLight) {
    light = isLight;
    matTop.map = (light ? matPaint.light : matPaint.dark).tex;
    matTop.needsUpdate = true;
    edge.color.set(light ? '#cababf' : '#120d0f');
    metal.color.set(light ? '#d4c8cc' : '#5e5054');
    padMat.color.set(light ? '#bdb0b4' : '#3c3034');
    fill.intensity = light ? 1.5 : 0.7;
    sun.intensity = light ? 2.8 : 2.4;
    dark.color.set(light ? '#544247' : '#2b1f23');
    blocks.uEdge.value.set(light ? '#e6a173' : PEACH);
    blocks.uEdgeAlt.value.set(light ? '#d9688b' : ROSE);
    waves.forEach((w) => w.material.color.set(light ? '#a04a2c' : PEACH));
    request();
  }

  /* ---------- motion ---------- */
  const st = { q: 0, tq: 0, b: reduced ? 1 : 0, tb: reduced ? 1 : 0, px: 0, py: 0, tpx: 0, tpy: 0, yaw: 0, pitch: 0, vy: 0, vp: 0, drag: null, idle: 0, act: 0, shown: 0, slide: 1, from: 0 };
  const weight = [0, 0, 0],
    look = new T.Vector3();
  let raf = 0,
    last = 0,
    running = false,
    painted = 0,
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
    /* keep the desk beside the copy on wide screens and below it on narrow ones */
    const wide = vw > 1040;
    camera.setViewOffset(vw, vh, wide ? -vw * 0.215 : 0, wide ? 0 : -vh * 0.215, vw, vh);
    camera.updateProjectionMatrix();
    request();
  }
  const nextScreen = document.createElement('canvas');
  nextScreen.width = screen.w;
  nextScreen.height = screen.h;
  function paintScreen(t) {
    const { g, w, h, tex } = screen,
      bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#3a1520');
    bg.addColorStop(1, '#110a0c');
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    if (st.slide >= 1) SCREENS[st.shown](g, w, h, t);
    else {
      /* the next screen takes over block by block, in a diagonal wave */
      SCREENS[st.from](g, w, h, t);
      const n = nextScreen.getContext('2d'),
        size = 50;
      n.fillStyle = bg;
      n.fillRect(0, 0, w, h);
      SCREENS[st.shown](n, w, h, t);
      for (let y = 0; y < h; y += size)
        for (let x = 0; x < w; x += size) {
          const chance = Math.abs(Math.sin(x * 12.99 + y * 78.23) * 43758.55) % 1,
            k = clamp((st.slide * 1.3 - ((x + y) / (w + h)) * 0.75 - chance * 0.25) / 0.3);
          if (!k) continue;
          const s = size * smooth(k),
            o = (size - s) / 2;
          g.drawImage(nextScreen, x + o, y + o, s, s, x + o, y + o, s, s);
          if (k < 1) {
            g.globalAlpha = 1 - k;
            g.fillStyle = PEACH;
            g.fillRect(x + o, y + o, s, s);
            g.globalAlpha = 1;
          }
        }
    }
    tex.needsUpdate = true;
  }
  function frame(now) {
    raf = 0;
    const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016,
      gap = now - last;
    last = now;
    const t = reduced ? 3.2 : now / 1000;
    /* a device that struggles gets fewer pixels */
    if (running && gap < 400) {
      slow = gap > 34 ? slow + 1 : Math.max(0, slow - 1);
      if (slow > 40 && ratio > 0.8) {
        slow = 0;
        ratio *= 0.78;
        resize();
      }
    }
    const k = reduced ? 1e3 : 5;
    st.q = damp(st.q, st.tq, k, dt);
    st.b = Math.abs(st.tb - st.b) < 0.002 ? st.tb : damp(st.b, st.tb, reduced ? 1e3 : 7, dt);
    blocks.uBuild.value = st.b;
    /* objects come down onto the desk one after another */
    const lift = (from) => (1 - smooth((st.b - from) / 0.45)) * 1.5;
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
    const c = cameraAt(st.q),
      narrow = vw <= 1040,
      sway = reduced ? 0 : 1;
    const yaw = c.yaw + st.yaw + sway * (st.px * 0.2 + Math.sin(t * 0.45) * 0.035),
      pitch = clamp(c.pitch + st.pitch - sway * (st.py * 0.12 + Math.sin(t * 0.6) * 0.015), 0.08, 1.45);
    const dist = c.d * (narrow ? clamp(1.92 - camera.aspect * 0.8, 1.24, 1.7) : clamp(1.95 / camera.aspect, 1, 1.3));
    look.set(c.x * (narrow ? 0.85 : 1), c.y, c.z);
    camera.position.set(look.x + Math.sin(yaw) * Math.cos(pitch) * dist, look.y + Math.sin(pitch) * dist, look.z + Math.cos(yaw) * Math.cos(pitch) * dist);
    camera.lookAt(look);
    camera.rotateZ(c.roll);

    /* the laptop itself: lid, a small lift and a counter-turn */
    const open = c.lid;
    hinge.rotation.x = -open * 1.92;
    laptop.rotation.y = sway * (Math.sin(t * 0.5) * 0.02 - st.px * 0.06) + mix(-0.32, 0, open);
    laptop.position.y = sway * smooth(open) * (0.05 + Math.sin(t * 1.1) * 0.025) + lift(0) * 0.5;
    const lit = clamp((open - 0.25) * 1.6);
    screenMat.color.setScalar(0.04 + lit * 0.96);
    screenLight.intensity = lit * (light ? 2 : 5);

    if (st.act !== st.shown && st.slide >= 1) {
      st.from = st.shown;
      st.shown = st.act;
      st.slide = reduced ? 1 : 0;
    }
    st.slide = Math.min(1, st.slide + dt * 1.7);
    if (now - painted > (st.slide < 1 ? 33 : 80) || reduced) {
      painted = now;
      paintScreen(t);
    }

    for (let i = 0; i < 3; i++) weight[i] = damp(weight[i], st.act === i && st.q > 0.1 ? 1 : 0, reduced ? 1e3 : 3.5, dt);
    leds.forEach((l, i) => {
      l.visible = reduced || Math.sin(t * (3 + (i % 5)) + i * 2.3) > -0.35 + (1 - weight[0]) * 0.5;
    });
    waves.forEach((w, i) => {
      w.material.opacity = reduced ? 0.7 : clamp(Math.sin(t * 2.6 - i * 0.9) * 0.8) * (0.35 + weight[0] * 0.65);
    });
    tubes.forEach((m, i) => m.geometry.setDrawRange(0, Math.floor(60 * smooth((st.b - 0.4 - i * 0.08) / 0.42)) * 60));
    packets.forEach((p) => {
      p.m.visible = st.b > 0.97;
      p.m.position.copy(p.c.getPointAt((t * 0.22 + p.o) % 1));
    });
    net.position.y = lift(0.3);
    stack.scale.setScalar(mix(0.6, 1, weight[1]));
    stack.position.set(mix(-2.45, -3.05, weight[1]), lift(0.38), mix(-1.25, -0.45, weight[1]));
    talk.scale.setScalar(mix(0.62, 1, weight[2]));
    talk.position.set(mix(3.35, 2.8, weight[2]), lift(0.5), mix(1.3, 1.55, weight[2]));
    net.scale.setScalar(mix(0.9, 1.08, weight[0]));
    layers.forEach((l, i) => {
      l.position.y = 0.34 + i * mix(0.19, 0.62, weight[1]) + sway * Math.sin(t * 1.2 + i) * 0.03;
      l.rotation.y = sway * Math.sin(t * 0.5 + i * 0.8) * 0.07 + weight[1] * (i - 1) * 0.14;
    });
    ringMesh.scale.setScalar(1 + sway * Math.sin(t * 2) * 0.02);
    bars.forEach((m, i) => {
      m.scale.y = mix(0.12, 0.3 + i * 0.24, weight[2]) * (1 + sway * Math.sin(t * 1.6 + i) * 0.04);
    });
    ask.position.set(-0.62, mix(1.15, 1.72, weight[2]) + sway * Math.sin(t * 1.3) * 0.05, 0.1);
    answer.position.set(0.52, mix(1.25, 2.2, weight[2]) + sway * Math.sin(t * 1.3 + 1.6) * 0.05, -0.1);
    [ask, answer].forEach((m, i) => {
      m.scale.setScalar(mix(0.7, 1, weight[2]));
      m.rotation.y = sway * Math.sin(t * 0.7 + i * 2) * 0.12 + 0.1;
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
    acts: ACTS,
    progress(q) {
      st.tq = clamp(q);
      if (reduced) request();
    },
    /* 0 = nothing there, 1 = fully assembled */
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
