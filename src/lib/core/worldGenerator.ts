import type { OceanState, Blob, AgentState } from './types';
import { generateConvexPolygon, randomInt, dist } from './geometry';

const BLOB_COLORS = [
  'rgba(60, 100, 30, 0.75)',
  'rgba(80, 80, 80, 0.75)',
  'rgba(100, 60, 20, 0.75)',
  'rgba(140, 80, 10, 0.75)',
  'rgba(50, 90, 50, 0.75)',
];

function blobsOverlap(cx1: number, cy1: number, r1: number, cx2: number, cy2: number, r2: number): boolean {
  return dist({ x: cx1, y: cy1 }, { x: cx2, y: cy2 }) < r1 + r2 + 20;
}

export function generateOcean(canvasW: number, canvasH: number): OceanState {
  const blobs: Blob[] = [];
  const margin = 120;
  let attempts = 0;

  while (blobs.length < 5 && attempts < 200) {
    attempts++;
    const radius = randomInt(40, 90);
    const cx = randomInt(margin + radius, canvasW - margin - radius);
    const cy = randomInt(margin + radius, canvasH - margin - radius);
    const sides = randomInt(6, 10);

    const overlaps = blobs.some(b => {
      const bcx = b.vertices.reduce((s, v) => s + v.x, 0) / b.vertices.length;
      const bcy = b.vertices.reduce((s, v) => s + v.y, 0) / b.vertices.length;
      const br = Math.max(...b.vertices.map(v => dist(v, { x: bcx, y: bcy })));
      return blobsOverlap(cx, cy, radius, bcx, bcy, br);
    });

    if (overlaps) continue;

    blobs.push({
      id: blobs.length,
      vertices: generateConvexPolygon(cx, cy, radius, sides),
      color: BLOB_COLORS[blobs.length % BLOB_COLORS.length],
      opacity: 1,
      cleaning: false,
    });
  }

  const agent: AgentState = {
    pos: { x: 30, y: 30 },
    direction: { x: 1, y: 0 },
    phase: 'SEARCHING',
    borderTrace: [],
    borderStart: null,
    borderStartDir: null,
    targetBlobId: null,
    stepCount: 0,
    zigzagRow: 0,
    zigzagDir: 1,
    borderVertexIndex: 0,
    borderVertexT: 0,
  };

  return {
    blobs,
    agent,
    score: 0,
    log: ['Simulacion iniciada. Buscando contaminacion...'],
    running: false,
    speed: 16,
    canvasW,
    canvasH,
    results: [],
    totalCleaned: 0,
  };
}
