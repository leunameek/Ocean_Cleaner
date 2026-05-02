export type AgentPhase = 'SEARCHING' | 'BORDERING' | 'CLEANING';

export interface Vec2 { x: number; y: number; }

export interface Blob {
  id: number;
  vertices: Vec2[];
  color: string;
  opacity: number;
  cleaning: boolean;
}

export interface CleaningResult {
  blobId: number;
  perimeter: number;
  area: number;
  contaminationDegree: number;
}

export interface AgentState {
  pos: Vec2;
  direction: Vec2;
  phase: AgentPhase;
  borderTrace: Vec2[];
  borderStart: Vec2 | null;
  borderStartDir: Vec2 | null;
  targetBlobId: number | null;
  stepCount: number;
  zigzagRow: number;
  zigzagDir: 1 | -1;
  borderVertexIndex: number;
  borderVertexT: number;
}

export interface OceanState {
  blobs: Blob[];
  agent: AgentState;
  score: number;
  log: string[];
  running: boolean;
  speed: number;
  canvasW: number;
  canvasH: number;
  results: CleaningResult[];
  totalCleaned: number;
}
