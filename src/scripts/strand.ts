import {
  AdditiveBlending, BackSide, BoxGeometry, CanvasTexture, Color, CylinderGeometry, DirectionalLight, DynamicDrawUsage, InstancedMesh, LinearFilter, Matrix4, Mesh,
  MeshBasicMaterial, MeshPhysicalMaterial, MeshStandardMaterial, NormalBlending, Object3D, PerspectiveCamera, PlaneGeometry, PMREMGenerator, Quaternion,
  Scene, SphereGeometry, SRGBColorSpace, TextureLoader, Vector3, WebGLRenderer, ACESFilmicToneMapping,
} from 'three';
import { along, drape, network, orbit, people, screen, type Pearl } from './shapes';

/** Photo-studio lighting for the pearls: dark room, warm softboxes. */
function studio(renderer: WebGLRenderer) {
  const room = new Scene();
  room.add(new Mesh(new BoxGeometry(20, 20, 20), new MeshBasicMaterial({ color: new Color(0.16, 0.055, 0.085), side: BackSide })));
  const box = (color: Color, size: [number, number], at: [number, number, number]) => {
    const light = new Mesh(new PlaneGeometry(...size), new MeshBasicMaterial({ color, side: 2, blending: AdditiveBlending }));
    light.position.set(...at);
    light.lookAt(0, 0, 0);
    room.add(light);
  };
  box(new Color(11, 10, 9), [6, 4], [-4, 7, 6]);
  box(new Color(3.2, 2.5, 2.4), [3, 9], [9, 1, 3]);
  box(new Color(2, 0.8, 1.1), [10, 3], [0, -8, 2]);
  box(new Color(1.15, 0.95, 0.95), [9, 5], [2, 3, 9.8]);
  const pmrem = new PMREMGenerator(renderer);
  const { texture } = pmrem.fromScene(room, 0.03);
  pmrem.dispose();
  return texture;
}

function softDot() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 64;
  const c = canvas.getContext('2d')!;
  const g = c.createRadialGradient(32, 32, 2, 32, 32, 32);
  g.addColorStop(0, 'rgba(22,3,11,.6)');
  g.addColorStop(0.5, 'rgba(22,3,11,.26)');
  g.addColorStop(1, 'rgba(22,3,11,0)');
  c.fillStyle = g;
  c.fillRect(0, 0, 64, 64);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  return texture;
}

const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
const clamp = (v: number) => Math.min(1, Math.max(0, v));
const VIEW = 32;

export interface Frame {
  time: number;
  delta: number;
  /** 0 hero, 1 networks, 2 interfaces, 3 people, 4 closing. Fractions are in between. */
  act: number;
  pointer: { x: number; y: number; active: boolean };
}

export function strand(canvas: HTMLCanvasElement, portrait: HTMLImageElement, closing: HTMLElement, lastAct: HTMLElement) {
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const scene = new Scene();
  scene.environment = studio(renderer);
  const camera = new PerspectiveCamera(VIEW, 1, 10, 6000);
  const key = new DirectionalLight('#fff1e6', 1.5);
  key.position.set(-300, 600, 500);
  scene.add(key);

  const small = innerWidth < 700;
  const COUNT = small ? 150 : 216;
  const isGold = (i: number) => i % 9 === 4;
  const ball = new SphereGeometry(1, small ? 20 : 32, small ? 14 : 22);
  const pearls = new InstancedMesh(ball, new MeshPhysicalMaterial({ color: '#f6ebe2', roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.55, iridescenceIOR: 1.6, iridescenceThicknessMinimum: 180, iridescenceThicknessMaximum: 420, sheen: 0.25, sheenColor: new Color('#e9a9b4') }), COUNT);
  const gold = new InstancedMesh(ball, new MeshStandardMaterial({ color: '#d9a866', metalness: 1, roughness: 0.2 }), COUNT);
  const silk = new InstancedMesh(new CylinderGeometry(1, 1, 1, 6), new MeshStandardMaterial({ color: '#d9c097', roughness: 0.5, metalness: 0.3 }), COUNT);
  const shade = new InstancedMesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: softDot(), transparent: true, depthWrite: false, blending: NormalBlending, toneMapped: false }), COUNT);
  shade.renderOrder = 1;
  [silk, pearls, gold].forEach((mesh) => { mesh.renderOrder = 2; });
  [pearls, gold, silk, shade].forEach((mesh) => { mesh.frustumCulled = false; mesh.instanceMatrix.setUsage(DynamicDrawUsage); scene.add(mesh); });

  // An invisible copy of the portrait hides the pearls that pass behind it.
  const mask = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ colorWrite: false, alphaTest: 0.5, transparent: false }));
  mask.visible = false;
  scene.add(mask);
  const loadMask = () => new TextureLoader().load(portrait.currentSrc || portrait.src, (texture) => {
    texture.colorSpace = SRGBColorSpace;
    texture.minFilter = LinearFilter;
    texture.generateMipmaps = false;
    mask.material.map = texture;
    mask.material.needsUpdate = true;
    mask.visible = true;
  });
  if (portrait.complete) loadMask(); else portrait.addEventListener('load', loadMask, { once: true });

  let [width, height] = [1, 1];
  let radius = 8;
  let wide = true;
  let size = 500;
  let loop: Pearl[] = [];
  let closed: Pearl[] = [];
  let forms: Pearl[][] = [];
  const LOOP = 1200;

  const resize = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    wide = width > 860;
    renderer.setPixelRatio(Math.min(devicePixelRatio, small ? 1.6 : 1.75));
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.position.z = height / 2 / Math.tan((VIEW * Math.PI) / 360);
    camera.far = camera.position.z * 3;
    camera.updateProjectionMatrix();
    const box = portrait.getBoundingClientRect();
    const line = orbit(box.width, box.height);
    loop = along(line, LOOP, 1, true);
    radius = line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1], p[2] - line[i][2]), 0) / COUNT / 2;
    size = wide ? Math.min(width * 0.4, height * 0.72) : Math.min(width * 0.7, height * 0.35);
    forms = [network(size, COUNT), screen(size, COUNT), people(size, COUNT)];
    closed = along(drape(width, wide ? Math.min(height * 0.3, 260) : 120), COUNT);
  };

  const point = new Vector3();
  const from = new Vector3();
  const positions = Array.from({ length: COUNT }, () => new Vector3());
  const push = Array.from({ length: COUNT }, () => new Vector3());
  const speed = Array.from({ length: COUNT }, () => new Vector3());
  const scales = new Float32Array(COUNT);
  const dummy = new Object3D();
  const up = new Vector3(0, 1, 0);
  const turn = new Quaternion();
  const matrix = new Matrix4();
  const none = new Matrix4().makeScale(0, 0, 0);
  const tilt = { x: 0, y: 0 };

  /** Where pearl i sits in a given act, and how large it is. */
  const place = (act: number, i: number, time: number, hero: DOMRect, base: { hero: number[]; end: number; last: number }, out: Vector3) => {
    if (act === 0) {
      const p = loop[Math.floor(((i / COUNT + time * 0.006) % 1) * LOOP)];
      const drift = Math.sin(time * 0.7 + i * 0.06) * hero.height * 0.005;
      out.set(p.x + base.hero[0], p.y + base.hero[1] + drift, p.z);
      return 1;
    }
    if (act === 4) {
      const p = closed[i];
      out.set(p.x, p.y + base.end + Math.sin(time * 0.8 + i * 0.05) * 3, p.z);
      return width > 860 ? 1.05 : 0.9;
    }
    const p = forms[act - 1][i];
    const swing = act === 1 ? time * 0.16 : Math.sin(time * 0.32 + act) * 0.2 + (act === 2 ? -0.32 : 0.12);
    const [ry, rx] = [swing + tilt.x * 0.35, (act === 1 ? 0.12 : 0.05) - tilt.y * 0.25];
    const x1 = p.x * Math.cos(ry) + p.z * Math.sin(ry);
    const z1 = -p.x * Math.sin(ry) + p.z * Math.cos(ry);
    out.set(x1 + (wide ? width * 0.2 : 0), p.y * Math.cos(rx) - z1 * Math.sin(rx) + (wide ? 0 : height * 0.215), p.y * Math.sin(rx) + z1 * Math.cos(rx));
    if (act === 3) out.y += base.last;
    const fit = size / 560;
    // Traffic: a pulse that runs along the cables.
    const pulse = act === 1 && p.s < 1 ? Math.max(0, Math.sin(i * 0.55 - time * 3.2)) ** 6 * 0.65 : 0;
    return ((p.s + pulse) * 7.6 * fit) / radius;
  };

  const render = ({ time, delta, act, pointer }: Frame) => {
    const hero = portrait.getBoundingClientRect();
    const base = {
      hero: [hero.left + hero.width / 2 - width / 2, height / 2 - hero.top - hero.height / 2],
      end: height / 2 - closing.getBoundingClientRect().top + 30,
      last: Math.max(0, height - lastAct.getBoundingClientRect().bottom),
    };
    mask.position.set(base.hero[0], base.hero[1], 0);
    mask.scale.set(hero.width, hero.height, 1);
    const [px, py] = [(pointer.x - 0.5) * width, (0.5 - pointer.y) * height];
    const soft = 1 - Math.exp(-delta * 4);
    tilt.x += ((pointer.active ? pointer.x - 0.5 : 0) - tilt.x) * soft;
    tilt.y += ((pointer.active ? 0.5 - pointer.y : 0) - tilt.y) * soft;

    const step = Math.floor(act);
    const mix = act - step;
    const reach = wide ? 120 : 80;
    for (let i = 0; i < COUNT; i += 1) {
      let s = place(step, i, time, hero, base, point);
      if (mix > 0.0001) {
        // Pearls leave one after another, like a strand being pulled through.
        const t = ease(clamp(mix * 1.7 - (i / COUNT) * 0.7));
        from.copy(point);
        const next = place(step + 1, i, time, hero, base, point);
        const arc = Math.sin(t * Math.PI);
        point.lerpVectors(from, point, t);
        point.z += arc * (60 + (i % 7) * 34);
        point.y += arc * Math.sin(i * 0.21) * 70;
        s += (next - s) * t;
      }
      const [offset, v] = [push[i], speed[i]];
      if (pointer.active) {
        const dx = point.x + offset.x - px;
        const dy = point.y + offset.y - py;
        const far = Math.hypot(dx, dy) || 1;
        if (far < reach) {
          const force = (1 - far / reach) ** 2 * 5200 * delta;
          v.x += (dx / far) * force;
          v.y += (dy / far) * force;
          v.z += force * 0.6;
        }
      }
      v.addScaledVector(offset, -55 * delta).multiplyScalar(Math.exp(-6 * delta));
      offset.addScaledVector(v, delta);
      positions[i].copy(point).add(offset);
      scales[i] = radius * s * (isGold(i) ? 0.62 : 0.97);

      dummy.position.copy(positions[i]);
      dummy.scale.setScalar(scales[i]);
      dummy.updateMatrix();
      pearls.setMatrixAt(i, isGold(i) ? none : dummy.matrix);
      gold.setMatrixAt(i, isGold(i) ? dummy.matrix : none);
      const { x, y, z } = positions[i];
      if (z > 0) {
        const r = scales[i] * (3.1 + z * 0.004);
        matrix.makeScale(r, r, 1).setPosition(x + 5 + z * 0.03, y - scales[i] * 0.9 - z * 0.07, 1);
        shade.setMatrixAt(i, matrix);
      } else shade.setMatrixAt(i, none);
    }
    for (let i = 0; i < COUNT; i += 1) {
      const [a, b] = [positions[i], positions[(i + 1) % COUNT]];
      const gap = a.distanceTo(b);
      if (gap > radius * 5.2) { silk.setMatrixAt(i, none); continue; }
      turn.setFromUnitVectors(up, point.subVectors(b, a).normalize());
      silk.setMatrixAt(i, matrix.compose(from.addVectors(a, b).multiplyScalar(0.5), turn, dummy.scale.set(radius * 0.09, gap, radius * 0.09)));
    }
    [pearls, gold, silk, shade].forEach((mesh) => { mesh.instanceMatrix.needsUpdate = true; });
    renderer.render(scene, camera);
  };

  /** Fewer pixels for devices that can't keep up. */
  const lighten = () => { renderer.setPixelRatio(1); renderer.setSize(width, height, false); };

  return { resize, render, lighten };
}
