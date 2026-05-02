<script lang="ts">
  import agentImg from '$lib/images/agent_in_the_sea.png';
  import type { OceanState } from '$lib/core/types';

  let { oceanState }: { oceanState: OceanState } = $props();

  let canvas: HTMLCanvasElement;
  let imgEl: HTMLImageElement;
  let imgReady = $state(false);

  $effect(() => {
    if (!canvas || !imgReady) return;
    draw(oceanState);
  });

  function draw(s: OceanState) {
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = s.canvasW;
    const H = s.canvasH;

    const bg = ctx.createLinearGradient(0, 0, 0, H);
    bg.addColorStop(0, '#041d36');
    bg.addColorStop(1, '#020c18');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    ctx.save();
    ctx.globalAlpha = 0.12;
    ctx.strokeStyle = '#00b4d8';
    ctx.lineWidth = 1;
    const t = Date.now() / 3000;
    for (let row = 0; row < 6; row++) {
      const baseY = (row / 5) * H;
      ctx.beginPath();
      for (let x = 0; x <= W; x += 4) {
        const y = baseY + Math.sin((x / 80) + t + row * 0.7) * 6;
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.restore();

    for (const blob of s.blobs) {
      if (blob.vertices.length < 3) continue;
      ctx.save();
      ctx.globalAlpha = blob.opacity;

      ctx.beginPath();
      ctx.moveTo(blob.vertices[0].x, blob.vertices[0].y);
      for (let i = 1; i < blob.vertices.length; i++) {
        ctx.lineTo(blob.vertices[i].x, blob.vertices[i].y);
      }
      ctx.closePath();

      ctx.fillStyle = blob.color;
      ctx.fill();
      ctx.strokeStyle = '#1a1a1a';
      ctx.lineWidth = 2;
      ctx.stroke();

      if (blob.cleaning) {
        ctx.strokeStyle = '#ff6b6b';
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.restore();
    }

    if (s.agent.phase === 'BORDERING' && s.agent.borderTrace.length > 1) {
      ctx.save();
      ctx.globalAlpha = 0.85;
      ctx.strokeStyle = '#ffe066';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([3, 5]);
      ctx.beginPath();
      ctx.moveTo(s.agent.borderTrace[0].x, s.agent.borderTrace[0].y);
      for (let i = 1; i < s.agent.borderTrace.length; i++) {
        ctx.lineTo(s.agent.borderTrace[i].x, s.agent.borderTrace[i].y);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.restore();
    }

    const ax = s.agent.pos.x;
    const ay = s.agent.pos.y;
    const angle = Math.atan2(s.agent.direction.y, s.agent.direction.x) + Math.PI / 4;

    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.drawImage(imgEl, -24, -24, 48, 48);
    ctx.restore();

    const dotColor =
      s.agent.phase === 'SEARCHING' ? '#44ff88' :
      s.agent.phase === 'BORDERING' ? '#ffe066' : '#ff4444';

    ctx.save();
    ctx.fillStyle = dotColor;
    ctx.shadowColor = dotColor;
    ctx.shadowBlur = 6;
    ctx.beginPath();
    ctx.arc(ax, ay - 32, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
</script>

<img
  bind:this={imgEl}
  src={agentImg}
  alt=""
  style="display:none"
  onload={() => { imgReady = true; }}
/>
<canvas
  bind:this={canvas}
  width={oceanState.canvasW}
  height={oceanState.canvasH}
  class="rounded-lg"
  style="border: 1px solid #0077b6; display: block;"
></canvas>
