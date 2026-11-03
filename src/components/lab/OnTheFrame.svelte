<script lang="ts">
	// Ñandutí is made on a frame: threads are stretched from the center to pins
	// on the edge, then the pattern is worked ring by ring. Weave it yourself,
	// then cut it free.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;
	const SPOKES = 48;
	const lace = weave(1961, { spokes: SPOKES, rings: 8, accents: 2 });
	const N = lace.ringCount;

	let woven = $state(1);
	let cut = $state(false);
	let kick = () => {};
	const startedAt: number[] = [0];
	let cutAt = 0;

	function next() {
		if (cut) {
			woven = 1;
			cut = false;
			startedAt.length = 0;
			startedAt.push(performance.now());
		} else if (woven < N) {
			startedAt[woven] = performance.now();
			woven += 1;
		} else {
			cut = true;
			cutAt = performance.now();
		}
		kick();
	}

	onMount(() => {
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = reducedMotion();
		startedAt[0] = performance.now();

		const l = loop(canvas, (ctx, size, now) => {
			const half = size / 2;
			const k = half * 0.62; // lace sits inside the frame
			const frameIn = half * 0.92;
			const cutF = cut ? (reduced ? 1 : ease((now - cutAt) / 900)) : 0;
			const grow = 1 + cutF * (0.9 / 0.62 - 1); // the freed lace eases up to full size
			const map = (p: [number, number]): [number, number] => [half + p[0] * k * grow, half + p[1] * k * grow];

			// frame, pins, and the warp stretched out to them
			ctx.globalAlpha = 1 - cutF;
			if (ctx.globalAlpha > 0) {
				ctx.strokeStyle = c.thread;
				ctx.lineWidth = 1;
				ctx.globalAlpha = 0.5 * (1 - cutF);
				ctx.beginPath();
				ctx.roundRect(half - frameIn, half - frameIn, frameIn * 2, frameIn * 2, 6);
				ctx.stroke();
				for (let i = 0; i < SPOKES; i++) {
					const a = (i / SPOKES) * Math.PI * 2;
					const cx = Math.cos(a), sy = Math.sin(a);
					const d = frameIn / Math.max(Math.abs(cx), Math.abs(sy));
					ctx.globalAlpha = 0.18 * (1 - cutF);
					ctx.beginPath();
					ctx.moveTo(half + cx * k * 0.03, half + sy * k * 0.03);
					ctx.lineTo(half + cx * d, half + sy * d);
					ctx.stroke();
					ctx.globalAlpha = 0.6 * (1 - cutF);
					ctx.fillStyle = c.thread;
					ctx.beginPath();
					ctx.arc(half + cx * d, half + sy * d, 1.6, 0, Math.PI * 2);
					ctx.fill();
				}
			}
			ctx.globalAlpha = 1;

			// once cut, the warp is trimmed to the lace's edge
			let busy = cut && cutF < 1;
			drawLace(ctx, { ...lace, warp: cut ? lace.warp : [] }, map, (s) => (s.ring < 0 ? { stroke: c.thread, alpha: 0.16 * cutF, width: 0.75 } : style(s)), (s) => {
				if (s.ring < 0) return 1;
				if (s.ring >= woven) return 0;
				const f = reduced ? 1 : ease((now - (startedAt[s.ring] ?? 0)) / 1100);
				if (f < 1) busy = true;
				return f;
			});
			return busy;
		});
		kick = l.kick;
		return l.destroy;
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="A ñandutí on its frame, {woven} of {N} rings woven"></canvas>
	<div class="controls">
		<button onclick={next}>
			{#if cut}Start a new one{:else if woven < N}Weave the next ring{:else}Cut it from the frame{/if}
		</button>
		<span aria-live="polite">{cut ? 'Finished' : `${woven} of ${N} rings`}</span>
	</div>
</div>

<style>
	.wrap { display: grid; gap: 12px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; }
	.controls { display: flex; justify-content: center; align-items: center; gap: 16px; font-size: 14px; color: var(--muted); }
	button {
		font: inherit;
		font-size: 15px;
		color: var(--ink);
		padding: 8px 16px;
		border: 1px solid var(--line);
		border-radius: 99px;
		background: #fff;
		cursor: pointer;
		transition: border-color 0.2s;
	}
	button:hover { border-color: var(--ink); }
</style>
