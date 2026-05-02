import type { Vec2 } from './types';

export function dist(a: Vec2, b: Vec2): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  return Math.sqrt(dx * dx + dy * dy);
}

export function pointInPolygon(p: Vec2, poly: Vec2[]): boolean {
  let inside = false;
  const n = poly.length;
  for (let i = 0, j = n - 1; i < n; j = i++) {
    const xi = poly[i].x, yi = poly[i].y;
    const xj = poly[j].x, yj = poly[j].y;
    const intersect = ((yi > p.y) !== (yj > p.y)) &&
      (p.x < (xj - xi) * (p.y - yi) / (yj - yi) + xi);
    if (intersect) inside = !inside;
  }
  return inside;
}

export function polygonPerimeter(pts: Vec2[]): number {
  let total = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    total += dist(pts[i], pts[(i + 1) % n]);
  }
  return total;
}

export function shoelaceArea(pts: Vec2[]): number {
  let sum = 0;
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    sum += pts[i].x * pts[j].y;
    sum -= pts[j].x * pts[i].y;
  }
  return Math.abs(sum) / 2;
}

export function generateConvexPolygon(cx: number, cy: number, radius: number, sides: number): Vec2[] {
  const angles: number[] = [];
  for (let i = 0; i < sides; i++) {
    angles.push((i / sides) * Math.PI * 2 + (Math.random() - 0.5) * (Math.PI / sides) * 0.6);
  }
  angles.sort((a, b) => a - b);
  return angles.map(a => ({
    x: cx + Math.cos(a) * radius * (0.7 + Math.random() * 0.3),
    y: cy + Math.sin(a) * radius * (0.7 + Math.random() * 0.3),
  }));
}

export function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}
