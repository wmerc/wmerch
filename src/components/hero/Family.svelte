<script lang="ts">
	// One set of rules, a family of outcomes. Same thread count, same number of
	// rings; each sibling makes different choices within them.
	import { onMount } from 'svelte';
	import { weave, type Lace } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, reducedMotion } from '../../lib/laceCanvas';

	const COLS = 4, ROWS = 3, SPOKES = 48, RINGS = 6;
	const family: Lace[] = Array.from({ length: COLS * ROWS }, (_, i) => weave(300 + i * 17, { spokes: SPOKES, rings: RINGS, accents: 2 }));

	let canvas: HTMLCanvasElement;
	let active = $state(5);
	let pointing = $state(false);
	const motifs = (l: Lace) => l.rules!.map((r) => r.kind).join(', ');

	onMount(() => {
		const c = cssColors(canvas);
		const styles = family.map(() => classicStyle(c));
		const reduced = reducedMotion();
		const glow = family.map((_, i) => (i === active ? 1 : 0));

		const l = loop(canvas, (ctx, size) => {
			const W = canvas.clientWidth, H = W * (ROWS / COLS);
			const gx = W / COLS, gy = H / ROWS, k = Math.min(gx, gy) * 0.42;
			let busy = false;
			family.forEach((lace, i) => {
				const to = i === active ? 1 : 0;
				glow[i] += (to - glow[i]) * (reduced ? 1 : 0.12);
				if (Math.abs(glow[i] - to) > 0.002) busy = true;
				const g = glow[i];
				const x = gx * (i % COLS) + gx / 2, y = gy * Math.floor(i / COLS) + gy / 2;
				const s = 1 + g * 0.06;
				drawLace(ctx, lace, (p) => [x + p[0] * k * s, y + p[1] * k * s], (st) => {
					const base = styles[i](st)!;
					if (st.ring < 0) return { ...base, alpha: 0.08 + 0.1 * g };
					return st.accent
						? { ...base, stroke: g > 0.05 ? base.stroke : c.thread, alpha: 0.45 + 0.5 * g, width: 0.8 + 0.6 * g }
						: { ...base, alpha: 0.45 + 0.3 * g, width: 0.8 + 0.2 * g };
				});
			});
			return busy;
		}, COLS / ROWS);

		const idle = setInterval(() => {
			if (pointing || reduced) return;
			let n = active;
			while (n === active) n = Math.floor(Math.random() * family.length);
			active = n;
			l.kick();
		}, 2600);

		canvas.addEventListener('pointermove', (e) => {
			const r = canvas.getBoundingClientRect();
			const q = Math.floor(((e.clientX - r.left) / r.width) * COLS), row = Math.floor(((e.clientY - r.top) / r.height) * ROWS);
			pointing = true;
			const i = row * COLS + q;
			if (i !== active && i >= 0 && i < family.length) ((active = i), l.kick());
		});
		canvas.addEventListener('pointerleave', () => (pointing = false));
		return () => (clearInterval(idle), l.destroy());
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="Twelve ñandutí made from the same rules"></canvas>
	<p class="note" aria-live="polite">
		All twelve: {SPOKES} threads, {RINGS} rings, one center. This one: {motifs(family[active])}.
	</p>
</div>

<style>
	.wrap { display: grid; gap: 12px; }
	canvas { display: block; width: 100%; aspect-ratio: 4 / 3; }
	.note { margin: 0; font-size: 14px; color: var(--muted); text-align: center; min-height: 3em; }
</style>
