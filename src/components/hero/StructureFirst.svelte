<script lang="ts">
	// Structure first: threads and guide circles, then the rings fill in one at
	// a time. Point at an empty guide to fill it now.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
		const rules = lace.rules!;
		const N = lace.ringCount;
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = reducedMotion();
		const start = performance.now();
		const STRUCT_MS = 1400, PACE = 2200, WEAVE = 1300, INSET = 0.9;
		const filledAt = new Array(N).fill(Infinity);
		filledAt[0] = reduced ? 0 : start + STRUCT_MS;
		let hover = -1;

		const nextAuto = (now: number) => {
			// the next empty ring fills one pace after the latest fill
			const latest = Math.max(...filledAt.filter((t) => t !== Infinity));
			const i = filledAt.findIndex((t) => t === Infinity);
			if (i >= 0 && now >= latest + PACE) filledAt[i] = now;
		};

		const l = loop(canvas, (ctx, size, now) => {
			if (reduced) filledAt.fill(0);
			nextAuto(now);
			const half = size / 2, k = half * INSET;
			const s = reduced ? 1 : ease((now - start) / STRUCT_MS);
			const allDone = filledAt.every((t) => now - t > WEAVE);
			const lastDone = Math.max(...filledAt) + WEAVE;
			const guideFade = allDone ? (reduced ? 1 : ease((now - lastDone) / 1000)) : 0;

			// the structure
			drawLace(ctx, { ...lace, rings: [] }, (p) => [half + p[0] * k, half + p[1] * k], () => ({ stroke: c.thread, alpha: 0.28 - 0.12 * guideFade, width: 0.7 }), () => s);
			ctx.lineWidth = 0.8;
			ctx.setLineDash([3, 4]);
			rules.forEach((r, i) => {
				const empty = !(now >= filledAt[i]);
				ctx.strokeStyle = i === hover && empty ? c.a : c.thread;
				ctx.globalAlpha = (i === hover && empty ? 0.9 : 0.3) * (1 - guideFade);
				ctx.beginPath();
				ctx.arc(half, half, r.r1 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * s);
				ctx.stroke();
			});
			ctx.setLineDash([]);
			ctx.globalAlpha = 1;

			// the details
			drawLace(ctx, { ...lace, warp: [] }, (p) => [half + p[0] * k, half + p[1] * k], style, (st) =>
				now < filledAt[st.ring] ? 0 : reduced ? 1 : ease((now - filledAt[st.ring]) / WEAVE),
			);
			return guideFade < 1;
		});

		canvas.addEventListener('pointermove', (e) => {
			const r = canvas.getBoundingClientRect();
			const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / ((r.width / 2) * INSET);
			const i = rules.findIndex((rule, j) => j === 0 ? d <= rule.r1 : d > rules[j - 1].r1 && d <= rule.r1);
			hover = i;
			const now = performance.now();
			canvas.style.cursor = i >= 0 && now < filledAt[i] ? 'pointer' : '';
			if (i >= 0 && filledAt[i] === Infinity) filledAt[i] = now;
			l.kick();
		});
		canvas.addEventListener('pointerleave', () => ((hover = -1), l.kick()));
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A ñandutí's structure, with rings filling in one at a time"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; }
</style>
