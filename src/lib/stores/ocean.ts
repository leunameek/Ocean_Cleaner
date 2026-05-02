import { writable, get } from 'svelte/store';
import { generateOcean } from '$lib/core/worldGenerator';
import { stepAgent } from '$lib/core/agentLogic';
import type { OceanState } from '$lib/core/types';

const CANVAS_W = 800;
const CANVAS_H = 580;

function createOceanStore() {
  const store = writable<OceanState>(generateOcean(CANVAS_W, CANVAS_H));
  let interval: ReturnType<typeof setInterval> | null = null;

  function newGame() {
    stop();
    store.set(generateOcean(CANVAS_W, CANVAS_H));
  }

  function step() {
    store.update(s => {
      if (s.blobs.length === 0 && s.agent.phase === 'SEARCHING') return s;
      return stepAgent(s);
    });
  }

  function start() {
    if (interval) return;
    store.update(s => ({ ...s, running: true }));
    interval = setInterval(() => {
      const cur = get(store);
      if (cur.blobs.length === 0 && cur.agent.phase === 'SEARCHING') {
        stop(); return;
      }
      store.update(stepAgent);
    }, get(store).speed);
  }

  function stop() {
    if (interval) { clearInterval(interval); interval = null; }
    store.update(s => ({ ...s, running: false }));
  }

  function setSpeed(ms: number) {
    store.update(s => ({ ...s, speed: ms }));
    if (interval) { stop(); start(); }
  }

  return { subscribe: store.subscribe, newGame, step, start, stop, setSpeed };
}

export const oceanStore = createOceanStore();
