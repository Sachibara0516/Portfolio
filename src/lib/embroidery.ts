/**
 * Generates embroidery as SVG path data at build time.
 * Every shape is made of individual stitches, the way satin stitch fills a petal.
 */

type Point = readonly [number, number];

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
