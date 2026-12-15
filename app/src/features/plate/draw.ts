import { rng } from '@/core/random';

/** Utilidades de desenho procedural (formas orgânicas e cores). */

export type Pt = [number, number];

export function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const v = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(v, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r: number, g: number, b: number): string {
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Clareia (amt > 0) ou escurece (amt < 0) uma cor. */
export function shade(hex: string, amt: number): string {
  const [r, g, b] = hexToRgb(hex);
  if (amt >= 0) return rgbToHex(r + (255 - r) * amt, g + (255 - g) * amt, b + (255 - b) * amt);
  return rgbToHex(r * (1 + amt), g * (1 + amt), b * (1 + amt));
}

export function mix(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  return rgbToHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

/** Caminho suave e fechado passando pelos pontos (Catmull-Rom -> Bézier). */
export function smoothClosed(points: Pt[]): string {
  const n = points.length;
  if (n < 3) return '';
  let d = `M ${f(points[0][0])} ${f(points[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = points[(i - 1 + n) % n];
    const p1 = points[i];
    const p2 = points[(i + 1) % n];
    const p3 = points[(i + 2) % n];
    const c1: Pt = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Pt = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C ${f(c1[0])} ${f(c1[1])}, ${f(c2[0])} ${f(c2[1])}, ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + ' Z';
}

/** Mancha orgânica (amontoado de comida). */
export function blob(cx: number, cy: number, rx: number, ry: number, seed: string, wobble = 0.18, points = 11): string {
  const r = rng(seed);
  const pts: Pt[] = [];
  const rot = r() * Math.PI * 2;
  for (let i = 0; i < points; i++) {
    const a = rot + (i / points) * Math.PI * 2;
    const k = 1 + (r() - 0.5) * 2 * wobble;
    pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
  }
  return smoothClosed(pts);
}

/** Pontos espalhados dentro de uma elipse (com distância mínima aproximada). */
export function scatter(cx: number, cy: number, rx: number, ry: number, count: number, seed: string, minDist = 0): Pt[] {
  const r = rng(seed);
  const out: Pt[] = [];
  let tries = 0;
  while (out.length < count && tries < count * 25) {
    tries++;
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r());
    const p: Pt = [cx + Math.cos(a) * rx * d, cy + Math.sin(a) * ry * d];
    if (minDist > 0 && out.some((q) => (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2 < minDist * minDist)) continue;
    out.push(p);
  }
  return out;
}

export function f(n: number): string {
  return (Math.round(n * 10) / 10).toString();
}
