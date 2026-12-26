/**
 * Generates embroidery as SVG path data at build time.
 * Every shape is made of individual stitches, the way satin stitch fills a petal.
 */

type Point = readonly [number, number];
export type Curve = readonly [Point, Point, Point, Point];

const round = (value: number) => Math.round(value * 10) / 10;
const segment = (a: Point, b: Point) => `M${round(a[0])} ${round(a[1])}L${round(b[0])} ${round(b[1])}`;

interface ShapeOptions {
  origin: Point;
  /** Direction the shape grows in, in degrees. */
  angle: number;
  length: number;
  width: number;
  stitches?: number;
  start?: number;
}

/** Satin stitch: slanted parallel stitches that follow a petal outline. */
export function petal({ origin, angle, length, width, stitches = 11, start = 0.2 }: ShapeOptions) {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const place = (along: number, across: number): Point => [
    origin[0] + cos * along - sin * across,
    origin[1] + sin * along + cos * across,
  ];
  let path = '';
  for (let i = 0; i <= stitches; i += 1) {
    const t = i / stitches;
    const along = length * (start + (1 - start) * t);
    const half = (width / 2) * Math.sin(Math.PI * (0.1 + 0.76 * t ** 1.15));
    const slant = width * 0.1;
    path += segment(place(along - slant, -half), place(along + slant, half));
  }
  return path;
}

/** Fishbone stitch: angled stitches that meet at a centre vein. */
export function leaf({ origin, angle, length, width, stitches = 9 }: ShapeOptions) {
  const rad = (angle * Math.PI) / 180;
  const [cos, sin] = [Math.cos(rad), Math.sin(rad)];
  const place = (along: number, across: number): Point => [
    origin[0] + cos * along - sin * across,
    origin[1] + sin * along + cos * across,
  ];
  let path = '';
  for (let i = 0; i <= stitches; i += 1) {
    const t = i / stitches;
    const vein = length * t;
    const half = (width / 2) * Math.sin(Math.PI * (0.08 + 0.86 * t));
    const reach = Math.min(length, vein + half * 0.9);
    path += segment(place(vein, 0), place(reach, half)) + segment(place(vein, 0), place(reach, -half));
  }
  return path;
}

export function pointOn([a, b, c, d]: Curve, t: number): { point: Point; angle: number } {
  const u = 1 - t;
  const mix = (i: 0 | 1) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i];
  const slope = (i: 0 | 1) => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return { point: [mix(0), mix(1)], angle: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}

export const curvePath = (curves: readonly Curve[]) =>
  curves.map(([a, b, c, d]) => `M${a.join(' ')}C${[b, c, d].map((p) => p.join(' ')).join(' ')}`).join('');

/** Pairs of leaves along a stem. */
export function foliage(curve: Curve, count: number, size: number) {
  let path = '';
  for (let i = 0; i < count; i += 1) {
    const { point, angle } = pointOn(curve, (i + 0.7) / (count + 0.4));
    const side = i % 2 === 0 ? 1 : -1;
    path += leaf({ origin: point, angle: angle + side * 48, length: size, width: size * 0.42, stitches: 7 });
  }
  return path;
}
