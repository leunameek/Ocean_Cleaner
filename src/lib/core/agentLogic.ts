import type { OceanState, AgentState, Blob, Vec2 } from './types';
import { pointInPolygon, polygonPerimeter, shoelaceArea, dist, clamp } from './geometry';

const AGENT_SPEED = 3;
const AGENT_STEP_Y = 40;
const BORDER_STEP = 2;
const CLOSE_THRESHOLD = 8;
const MIN_BORDER_STEPS = 20;

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function normalize(dx: number, dy: number, fallback: Vec2): Vec2 {
  const len = Math.sqrt(dx * dx + dy * dy);
  return len > 0 ? { x: dx / len, y: dy / len } : fallback;
}

function findNearestVertexIndex(pos: Vec2, vertices: Vec2[]): number {
  let best = 0;
  let bestD = Infinity;
  for (let i = 0; i < vertices.length; i++) {
    const d = dist(pos, vertices[i]);
    if (d < bestD) { bestD = d; best = i; }
  }
  return best;
}

function stepSearching(agent: AgentState, state: OceanState): AgentState {
  const { canvasW, canvasH, blobs } = state;
  let { pos, zigzagRow, zigzagDir, stepCount } = agent;

  const newX = pos.x + AGENT_SPEED * zigzagDir;
  let newPos: Vec2 = { x: newX, y: pos.y };
  let newZigzagDir = zigzagDir;
  let newZigzagRow = zigzagRow;

  if (newX > canvasW - 24 || newX < 24) {
    newZigzagRow = zigzagRow + 1;
    newZigzagDir = (zigzagDir === 1 ? -1 : 1) as 1 | -1;
    newPos = {
      x: clamp(newX, 24, canvasW - 24),
      y: 30 + newZigzagRow * AGENT_STEP_Y,
    };
  }

  newPos.y = clamp(newPos.y, 24, canvasH - 24);
  newPos.x = clamp(newPos.x, 24, canvasW - 24);

  for (const blob of blobs) {
    if (blob.cleaning) continue;
    if (pointInPolygon(newPos, blob.vertices)) {
      const nearestIdx = findNearestVertexIndex(newPos, blob.vertices);
      return {
        ...agent,
        pos: newPos,
        phase: 'BORDERING',
        targetBlobId: blob.id,
        borderStart: { ...blob.vertices[nearestIdx] },
        borderStartDir: { x: zigzagDir, y: 0 },
        borderTrace: [{ ...blob.vertices[nearestIdx] }],
        borderVertexIndex: nearestIdx,
        borderVertexT: 0,
        stepCount: 0,
        zigzagDir: newZigzagDir,
        zigzagRow: newZigzagRow,
      };
    }
  }

  if (newPos.y >= canvasH - 24 || newZigzagRow * AGENT_STEP_Y + 30 > canvasH - 24) {
    return {
      ...agent,
      pos: { x: 30, y: 30 },
      zigzagRow: 0,
      zigzagDir: 1,
      stepCount: stepCount + 1,
    };
  }

  return {
    ...agent,
    pos: newPos,
    direction: normalize(newPos.x - pos.x, newPos.y - pos.y, agent.direction),
    zigzagDir: newZigzagDir,
    zigzagRow: newZigzagRow,
    stepCount: stepCount + 1,
  };
}

function stepBordering(agent: AgentState, state: OceanState): { agent: AgentState; blobs: Blob[]; log: string[] } {
  const blob = state.blobs.find(b => b.id === agent.targetBlobId);
  if (!blob) {
    return {
      agent: { ...agent, phase: 'SEARCHING', targetBlobId: null, borderTrace: [], borderStart: null },
      blobs: state.blobs,
      log: state.log,
    };
  }

  const verts = blob.vertices;
  const n = verts.length;
  let { borderVertexIndex, borderVertexT, borderTrace, stepCount } = agent;

  const currentVertex = verts[borderVertexIndex];
  const nextVertexIndex = (borderVertexIndex + 1) % n;

  const segLen = dist(currentVertex, verts[nextVertexIndex]);
  const tStep = segLen > 0 ? BORDER_STEP / segLen : 1;
  let newT = borderVertexT + tStep;
  let newVertexIndex = borderVertexIndex;

  if (newT >= 1) {
    newT = 0;
    newVertexIndex = nextVertexIndex;
  }

  const interpVertex = verts[newVertexIndex];
  const interpNext = verts[(newVertexIndex + 1) % n];
  const newPos: Vec2 = {
    x: lerp(interpVertex.x, interpNext.x, newT),
    y: lerp(interpVertex.y, interpNext.y, newT),
  };

  const newTrace = stepCount % 5 === 0 ? [...borderTrace, newPos] : borderTrace;
  const newStepCount = stepCount + 1;

  const startIdx = agent.borderStart ? findNearestVertexIndex(agent.borderStart, verts) : 0;
  const startDist = agent.borderStart ? dist(newPos, agent.borderStart) : Infinity;
  const hasLooped = newStepCount > MIN_BORDER_STEPS && newT < tStep && newVertexIndex === startIdx && startDist < CLOSE_THRESHOLD + 10;

  const newDirection = normalize(newPos.x - agent.pos.x, newPos.y - agent.pos.y, agent.direction);

  if (hasLooped) {
    const updatedBlobs = state.blobs.map(b =>
      b.id === blob.id ? { ...b, cleaning: true } : b
    );
    return {
      agent: {
        ...agent,
        pos: newPos,
        direction: newDirection,
        phase: 'CLEANING',
        borderTrace: newTrace,
        borderVertexIndex: newVertexIndex,
        borderVertexT: newT,
        stepCount: newStepCount,
      },
      blobs: updatedBlobs,
      log: [...state.log, `Perimetro trazado del blob #${blob.id}. Calculando contaminacion...`],
    };
  }

  return {
    agent: {
      ...agent,
      pos: newPos,
      direction: newDirection,
      borderTrace: newTrace,
      borderVertexIndex: newVertexIndex,
      borderVertexT: newT,
      stepCount: newStepCount,
    },
    blobs: state.blobs,
    log: state.log,
  };
}

function stepCleaning(agent: AgentState, state: OceanState): OceanState {
  const blob = state.blobs.find(b => b.id === agent.targetBlobId);
  if (!blob) {
    return {
      ...state,
      agent: { ...agent, phase: 'SEARCHING', targetBlobId: null, borderTrace: [], borderStart: null },
    };
  }

  const newOpacity = blob.opacity - 0.05;

  if (newOpacity <= 0) {
    const perimeter = polygonPerimeter(blob.vertices);
    const area = shoelaceArea(blob.vertices);
    const contaminationDegree = (area * perimeter) / 1000;

    const result = { blobId: blob.id, perimeter, area, contaminationDegree };
    const newBlobs = state.blobs.filter(b => b.id !== blob.id);
    const newScore = state.score + area;

    const logEntry = `Blob #${blob.id} limpiado — Area: ${area.toFixed(1)}px² | Perimetro: ${perimeter.toFixed(1)}px | Contaminacion: ${contaminationDegree.toFixed(2)}`;

    const agentStartX = state.agent.zigzagDir === 1 ? 30 : state.canvasW - 30;
    const agentY = 30 + state.agent.zigzagRow * AGENT_STEP_Y;

    return {
      ...state,
      blobs: newBlobs,
      agent: {
        ...agent,
        pos: { x: agentStartX, y: clamp(agentY, 24, state.canvasH - 24) },
        phase: 'SEARCHING',
        targetBlobId: null,
        borderTrace: [],
        borderStart: null,
        borderStartDir: null,
        borderVertexIndex: 0,
        borderVertexT: 0,
        stepCount: 0,
      },
      score: newScore,
      totalCleaned: state.totalCleaned + 1,
      results: [...state.results, result],
      log: [...state.log, logEntry],
    };
  }

  const updatedBlobs = state.blobs.map(b =>
    b.id === blob.id ? { ...b, opacity: newOpacity } : b
  );

  return { ...state, blobs: updatedBlobs };
}

export function stepAgent(state: OceanState): OceanState {
  const { agent } = state;

  if (agent.phase === 'SEARCHING') {
    const newAgent = stepSearching(agent, state);
    return { ...state, agent: newAgent };
  }

  if (agent.phase === 'BORDERING') {
    const { agent: newAgent, blobs, log } = stepBordering(agent, state);
    return { ...state, agent: newAgent, blobs, log };
  }

  if (agent.phase === 'CLEANING') {
    return stepCleaning(agent, state);
  }

  return state;
}
