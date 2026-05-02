<script lang="ts">
  import { oceanStore } from '$lib/stores/ocean';
  import type { CleaningResult } from '$lib/core/types';

  let score = $state(0);
  let blobsLeft = $state(0);
  let totalCleaned = $state(0);
  let lastResult = $state<CleaningResult | null>(null);
  let log = $state<string[]>([]);
  let phase = $state('SEARCHING');

  oceanStore.subscribe(s => {
    score = s.score;
    blobsLeft = s.blobs.length;
    totalCleaned = s.totalCleaned;
    lastResult = s.results.length > 0 ? s.results[s.results.length - 1] : null;
    log = s.log;
    phase = s.agent.phase;
  });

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

<div class="flex flex-col gap-3 text-xs font-mono">

  <div class="panel-ocean rounded-sm p-3 flex flex-col gap-2">
    <span class="label-ocean">Estado del Ocean</span>
    <div class="grid grid-cols-2 gap-x-3 gap-y-1.5">
      <span style="color:#0096c7">Fase</span>
      <span style="color:{phaseColor[phase]}">{phaseLabel[phase] ?? phase}</span>

      <span style="color:#0096c7">Blobs restantes</span>
      <span style="color:#caf0f8">{blobsLeft}</span>

      <span style="color:#0096c7">Limpiados</span>
      <span style="color:#44ff88">{totalCleaned}</span>

      <span style="color:#0096c7">Area total limpiada</span>
      <span style="color:#00b4d8">{score.toFixed(1)} px²</span>
    </div>
  </div>

  {#if lastResult}
    <div class="panel-ocean rounded-sm p-3 flex flex-col gap-2">
      <span class="label-ocean">Ultimo Resultado</span>
      <div class="grid grid-cols-2 gap-x-3 gap-y-1.5">
        <span style="color:#0096c7">Blob ID</span>
        <span style="color:#caf0f8">#{lastResult.blobId}</span>

        <span style="color:#0096c7">Perimetro</span>
        <span style="color:#caf0f8">{lastResult.perimeter.toFixed(1)} px</span>

        <span style="color:#0096c7">Area</span>
        <span style="color:#caf0f8">{lastResult.area.toFixed(1)} px²</span>

        <span style="color:#0096c7">Contaminacion</span>
        <span style="color:#ff8844;font-weight:600">{lastResult.contaminationDegree.toFixed(2)}</span>
      </div>
    </div>
  {/if}

  <div class="panel-ocean rounded-sm p-3 flex flex-col gap-2">
    <span class="label-ocean">Bitacora</span>
    <div class="flex flex-col gap-0.5 max-h-44 overflow-y-auto pr-1">
      {#each [...log].reverse().slice(0, 8) as entry, i}
        <span
          class="leading-relaxed"
          style="color:{i === 0 ? '#90e0ef' : '#0077b6'}"
        >{entry}</span>
      {/each}
    </div>
  </div>

</div>
