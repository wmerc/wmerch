<script lang="ts">
	// A few rules, exposed. Change them and the lace re-forms around them.
	import { onMount } from 'svelte';
	import { weave, type Lace } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, toPx, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;
	let threads = $state(72);
	let rings = $state(9);
	let seed = $state(1987);
	let redraw = (_animate: boolean) => {};

	onMount(() => {
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		let lace: Lace, style = classicStyle(c), t0 = 0;
		redraw = (animate) => {
			lace = weave(seed, { spokes: threads, rings, accents: 2 });
			style = classicStyle(c);
			t0 = animate && !reduced ? performance.now() : -1e9;
			l.kick();
		};
		const l = loop(canvas, (ctx, size, now) => {
			if (!lace) return false;
			const t = (now - t0) / 1600;
			drawLace(ctx, lace, toPx(size), style, weaveFrac(t, lace.ringCount));
			return t < 1;
		});
		redraw(true);
		return l.destroy;
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="A ñandutí with {threads} threads and {rings} rings"></canvas>
	<div class="rules">
		<label>
			<span>Threads <output>{threads}</output></span>
			<input type="range" min="24" max="120" step="12" bind:value={threads} oninput={() => redraw(false)} />
		</label>
		<label>
			<span>Rings <output>{rings}</output></span>
			<input type="range" min="3" max="13" step="1" bind:value={rings} oninput={() => redraw(false)} />
		</label>
		<button onclick={() => ((seed = (seed * 48271) % 2147483647), redraw(true))}>Weave a variation</button>
	</div>
</div>

<style>
	.wrap { display: grid; gap: 16px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; }
	.rules {
		display: grid;
		grid-template-columns: 1fr 1fr auto;
		gap: 12px 20px;
		align-items: end;
		font-size: 14px;
		color: var(--muted);
	}
	label { display: grid; gap: 6px; }
	label span { display: flex; justify-content: space-between; }
	output { color: var(--ink); font-variant-numeric: tabular-nums; }
	input[type='range'] { width: 100%; accent-color: var(--accent-a); }
	button {
		font: inherit;
		color: var(--ink);
		padding: 7px 14px;
		border: 1px solid var(--line);
		border-radius: 99px;
		background: #fff;
		cursor: pointer;
		white-space: nowrap;
	}
	button:hover { border-color: var(--ink); }
	@media (max-width: 480px) {
		.rules { grid-template-columns: 1fr 1fr; }
		button { grid-column: 1 / -1; justify-self: center; }
	}
</style>
