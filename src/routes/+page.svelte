<script lang="ts">
  import { oceanStore } from '$lib/stores/ocean';
  import OceanCanvas from '$lib/components/OceanCanvas.svelte';
  import Controls from '$lib/components/Controls.svelte';
  import StatusPanel from '$lib/components/StatusPanel.svelte';
  import type { OceanState } from '$lib/core/types';

  let state = $state<OceanState | null>(null);

  oceanStore.subscribe(s => { state = s; });
</script>

<svelte:head>
  <title>Ocean Cleaner</title>
</svelte:head>

<main class="min-h-screen flex flex-col gap-0" style="background:#020c18">

  <header
    class="flex items-center justify-between px-6 py-3 border-b"
    style="border-color:#0077b6; background:linear-gradient(to bottom,#03132a,#020c18)"
  >
    <div class="flex flex-col">
      <h1
        class="text-2xl font-bold tracking-widest"
        style="color:#00b4d8; font-family:'Cinzel',serif; text-shadow:0 0 20px rgba(0,180,216,0.4)"
      >
        Ocean Cleaner
      </h1>
      <span
        class="text-xs tracking-[0.3em] uppercase"
        style="color:#0077b6; font-family:'Cinzel',serif"
      >
        Simulacion de Agente Autonomo
      </span>
    </div>

    <div class="flex items-center gap-5 text-xs font-mono" style="color:#0096c7">
      <div class="flex flex-col items-center">
        <span class="label-ocean">Blobs</span>
        <span style="color:#00b4d8">{state ? state.blobs.length : 0}</span>
      </div>
      <div style="width:1px;height:2rem;background:linear-gradient(to bottom,transparent,#0077b6,transparent)"></div>
      <div class="flex flex-col items-center">
        <span class="label-ocean">Limpiados</span>
        <span style="color:#44ff88">{state ? state.totalCleaned : 0}</span>
      </div>
      <div style="width:1px;height:2rem;background:linear-gradient(to bottom,transparent,#0077b6,transparent)"></div>
      <div class="flex flex-col items-center">
        <span class="label-ocean">Puntuacion</span>
        <span style="color:#00b4d8">{state ? state.score.toFixed(1) : '0.0'}</span>
      </div>
    </div>
  </header>

  <div class="flex flex-col lg:flex-row gap-6 flex-1 p-6 min-h-0">

    <div class="flex flex-col items-center justify-start flex-1 overflow-y-auto">
      {#if state}
        <OceanCanvas oceanState={state} />
      {/if}

      {#if state && state.blobs.length === 0 && state.agent.phase === 'SEARCHING'}
        <div
          class="mt-6 px-6 py-3 rounded text-center border"
          style="background:linear-gradient(135deg,#031a2a,#020c18);border-color:#00b4d8;color:#00b4d8;font-family:'Cinzel',serif;letter-spacing:0.15em;box-shadow:0 0 20px rgba(0,180,216,0.2)"
        >
          ¡Oceano limpio! Todo el oceano ha sido descontaminado.
        </div>
      {/if}
    </div>

    <aside class="w-full lg:w-72 flex-shrink-0 flex flex-col gap-4 overflow-y-auto">
      <Controls />
      <hr class="divider-ocean" />
      <StatusPanel />
    </aside>
  </div>

  <footer
    class="px-6 py-2 border-t flex flex-wrap gap-x-5 gap-y-1 font-mono text-xs"
    style="border-color:#03132a; color:#0077b6"
  >
    <span>Verde = Buscando</span>
    <span>Amarillo = Bordeando</span>
    <span>Rojo = Limpiando</span>
    <span>Linea amarilla = Traza del perimetro</span>
  </footer>

</main>
