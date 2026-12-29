/** The arrangements one strand of pearls can take. All units are CSS pixels, y up. */
export interface Pearl { x: number; y: number; z: number; s: number }
type P = readonly [number, number, number];
type Line = readonly P[];

const lengthOf = (line: Line) => line.slice(1).reduce((sum, p, i) => sum + Math.hypot(p[0] - line[i][0], p[1] - line[i][1], p[2] - line[i][2]), 0);

/** Places `count` pearls at equal distances along a line. */
export function along(line: Line, count: number, s = 1, closed = false): Pearl[] {
  const total = lengthOf(line);
  const out: Pearl[] = [];
  let index = 0;
  let passed = 0;
  let step = lengthOf(line.slice(0, 2));
  for (let i = 0; i < count; i += 1) {
    const target = (total * i) / Math.max(1, closed ? count : count - 1);
    while (passed + step < target && index < line.length - 2) {
      passed += step;
      index += 1;
      step = lengthOf(line.slice(index, index + 2));
    }
    const t = step ? Math.min(1, (target - passed) / step) : 0;
    const [a, b] = [line[index], line[index + 1]];
    out.push({ x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, z: a[2] + (b[2] - a[2]) * t, s });
  }
  return out;
}

/** Shares pearls between several lines in proportion to their length. */
function spread(lines: readonly { line: Line; s?: number }[], count: number): Pearl[] {
  const total = lines.reduce((sum, { line }) => sum + lengthOf(line), 0);
  let used = 0;
  return lines.flatMap(({ line, s = 1 }, i) => {
    const n = i === lines.length - 1 ? count - used : Math.max(2, Math.round((count * lengthOf(line)) / total));
    used += n;
    return along(line, n, s);
  });
}

const curve = (n: number, at: (t: number) => P): Line => Array.from({ length: n + 1 }, (_, i) => at(i / n));
const TAU = Math.PI * 2;

/** Two loose loops around a portrait of width w and height h, centred on the origin. */
export const orbit = (w: number, h: number): Line => curve(480, (t) => {
  const a = t * TAU * 2;
  const wide = 0.475 + 0.04 * Math.cos(t * TAU);
  return [Math.cos(a) * w * wide, -h * 0.21 + h * 0.085 * Math.sin(t * TAU) + Math.cos(a) * h * 0.075 - Math.max(0, Math.sin(a)) * h * 0.09, Math.sin(a) * w * 0.42];
});

const nodes: P[] = [
  [0, 0.02, 0.1], [-0.5, 0.3, 0.05], [-0.16, 0.46, -0.25], [0.36, 0.36, 0.2], [0.55, 0.02, -0.2], [0.34, -0.36, 0.15],
  [-0.08, -0.46, -0.15], [-0.48, -0.2, 0.25], [0.12, 0.16, -0.45], [-0.22, -0.12, -0.42],
];
const edges = [[0, 1], [0, 3], [0, 5], [0, 7], [0, 8], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 7], [7, 1], [8, 4], [9, 6], [9, 0], [2, 8]] as const;

export function network(size: number, count: number): Pearl[] {
  const place = (p: P): P => [p[0] * size, p[1] * size, p[2] * size];
  const hubs = nodes.map((p, i) => ({ x: p[0] * size, y: p[1] * size, z: p[2] * size, s: i === 0 ? 3.6 : 2.3 }));
  return [...hubs, ...spread(edges.map(([a, b]) => ({ line: [place(nodes[a]), place(nodes[b])], s: 0.62 })), count - hubs.length)];
}

export function screen(size: number, count: number): Pearl[] {
  const [w, h, r] = [size * 0.62, size * 0.41, size * 0.05];
  const corner = (cx: number, cy: number, from: number): P[] => Array.from({ length: 7 }, (_, i) => {
    const a = from + (i / 6) * (Math.PI / 2);
    return [cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0];
  });
  const frame: P[] = [...corner(w - r, h - r, 0), ...corner(r - w, h - r, Math.PI / 2), ...corner(r - w, r - h, Math.PI), ...corner(w - r, r - h, Math.PI * 1.5)];
  const top = h - size * 0.12;
  const side = -w + size * 0.3;
  const lift = size * 0.09;
  const chart = curve(60, (t) => [side + size * 0.12 + t * size * 0.66, -size * 0.2 + t * size * 0.22 + Math.sin(t * 9) * size * 0.05, lift]);
  const bar = (x: number, y: number, long: number, z = 0): { line: Line; s: number } => ({ line: [[x, y, z], [x + long, y, z]], s: 0.72 });
  return spread([
    { line: [...frame, frame[0]] },
    { line: [[-w, top, 0], [w, top, 0]], s: 0.72 },
    { line: [[side, top, 0], [side, -h, 0]], s: 0.72 },
    ...[0, 1, 2].map((i) => bar(-w + size * 0.08, top - size * (0.12 + i * 0.11), size * 0.13)),
    ...[0, 1, 2].map((i) => bar(side + size * (0.12 + i * 0.25), top - size * 0.13, size * 0.15, lift * 0.6)),
    { line: chart, s: 1.1 },
  ], count);
}

export function people(size: number, count: number): Pearl[] {
  const person = (x: number, y: number, k: number, z: number): { line: Line; s?: number }[] => [
    { line: curve(60, (t) => [x + Math.cos(t * TAU + Math.PI / 2) * size * 0.15 * k, y + size * 0.2 * k + Math.sin(t * TAU + Math.PI / 2) * size * 0.175 * k, z]) },
    { line: curve(60, (t) => { const a = Math.PI * (1 - t); return [x + Math.cos(a) * size * 0.32 * k, y - size * 0.36 * k + Math.max(0, Math.sin(a)) ** 0.7 * size * 0.34 * k, z]; }) },
    { line: [[x - size * 0.32 * k, y - size * 0.36 * k, z], [x + size * 0.32 * k, y - size * 0.36 * k, z]], s: 0.6 },
  ];
  return spread([
    ...person(-size * 0.29, -size * 0.06, 1, size * 0.12),
    ...person(size * 0.36, -size * 0.13, 0.86, -size * 0.12),
    // The thread between them: what one says and the other understands.
    { line: curve(50, (t) => [-size * 0.18 + t * size * 0.46, size * 0.345 + Math.sin(t * Math.PI) * size * 0.16 - t * size * 0.09, size * 0.12 - t * size * 0.24]), s: 1.25 },
  ], count);
}

/** A necklace hung across the top of the closing section. */
export const drape = (w: number, sag: number): Line => [
  ...curve(120, (t) => [(t - 0.5) * w * 1.1, -(Math.sin(t * Math.PI) ** 0.9) * sag, 20]),
  ...curve(120, (t) => [(0.5 - t) * w * 1.1, -(Math.sin(t * Math.PI) ** 0.9) * sag * 0.56, -30]),
];
