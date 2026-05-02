<script lang="ts">
  import { oceanStore } from '$lib/stores/ocean';

  const { newGame, step, start, stop, setSpeed } = oceanStore;

  let state = $state({ running: false, speed: 16, phase: 'SEARCHING' as string });

  oceanStore.subscribe(s => {
    state.running = s.running;
    state.speed = s.speed;
    state.phase = s.agent.phase;
  });

  function handleSpeedChange(e: Event) {
    setSpeed(parseInt((e.target as HTMLInputElement).value));
  }

  const phaseLabel: Record<string, string> = {
    SEARCHING: 'Buscando',
    BORDERING: 'Bordeando',
    CLEANING: 'Limpiando',
  };

  const phaseColor: Record<string, string> = {
    SEARCHING: '#44ff88',
    BORDERING: '#ffe066',
    CLEANING: '#ff4444',
  };
</script>

<div class="flex flex-col gap-4">

  <div class="flex flex-col gap-2">
    <span class="label-ocean">Fase del Agente</span>
    <div
      class="px-3 py-1.5 rounded-sm text-xs font-mono text-center border"
      style="
        color: {phaseColor[state.phase]};
        border-color: {phaseColor[state.phase]}44;
        background: {phaseColor[state.phase]}11;
        box-shadow: 0 0 8px {phaseColor[state.phase]}33;
      "
    >
      {phaseLabel[state.phase] ?? state.phase}
    </div>
  </div>

  <hr class="divider-ocean" />

  <div class="flex flex-col gap-2">
    <span class="label-ocean">Controles</span>
    <div class="flex gap-2 flex-wrap">
      <button
        class="btn-ocean flex-1"
        disabled={state.running}
        onclick={step}
      >
        Paso
      </button>

      {#if state.running}
        <button class="btn-ocean flex-1" onclick={stop}>
          Pausar
        </button>
      {:else}
        <button
          class="btn-ocean flex-1"
          onclick={start}
        >
          Ejecutar
        </button>
      {/if}

      <button
        class="btn-ocean btn-ocean-danger flex-1"
        style="background:linear-gradient(to bottom,#a03010,#6a1e0c,#3a0e06);border-color:#3a0e06;border-top-color:#d04020;color:#caf0f8"
        onclick={newGame}
      >
        Reiniciar
      </button>
    </div>
  </div>

  <hr class="divider-ocean" />

  <div class="flex flex-col gap-2">
    <div class="flex justify-between items-baseline">
      <span class="label-ocean">Velocidad</span>
      <span class="font-mono text-xs" style="color:#00b4d8">{state.speed}ms/paso</span>
    </div>
    <input
      type="range"
      min="16"
      max="500"
      step="16"
      value={state.speed}
      oninput={handleSpeedChange}
      class="w-full"
      style="accent-color:#00b4d8"
    />
    <div class="flex justify-between text-xs font-mono" style="color:#0077b6">
      <span>Rapido</span>
      <span>Lento</span>
    </div>
  </div>

</div>
