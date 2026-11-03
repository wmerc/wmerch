<script lang="ts">
	// Rings as dials: drag around the center to turn them. Neighbouring rings turn
	// opposite ways at different speeds, coast, then click back into alignment.
	import { onMount } from 'svelte';
	import { weave, type Lace } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const SPOKES = 72;
		const lace = weave(77, { spokes: SPOKES, rings: 10, accents: 2 });
		const style = classicStyle(cssColors(canvas));
		const reduced = reducedMotion();
		const N = lace.ringCount;
		const perRing: Lace[] = Array.from({ length: N }, (_, i) => ({ warp: [], rings: lace.rings.filter((s) => s.ring === i), ringCount: N }));
		const warpOnly: Lace = { warp: lace.warp, rings: [], ringCount: N };
		const factor = Array.from({ length: N }, (_, i) => (i % 2 ? -1 : 1) * (1.3 - (0.8 * i) / N));
		const ang = new Array(N).fill(0), vel = new Array(N).fill(0);
		const SNAP = (Math.PI * 2) / SPOKES;

		let dragging = false, lastA = 0, lastT = 0;
		const start = performance.now();

		const l = loop(canvas, (ctx, size, now, dt) => {
			const half = size / 2, k = half * 0.9;
			let busy = dragging;
			if (!dragging && dt > 0)
				for (let i = 0; i < N; i++) {
					for (let s = 0; s < dt; s += 1 / 240) {
						if (Math.abs(vel[i]) > 0.9) vel[i] *= Math.exp(-1.6 / 240); // coast
						else {
							const target = Math.round(ang[i] / SNAP) * SNAP; // click into place
							vel[i] += (-70 * (ang[i] - target) - 9 * vel[i]) / 240;
						}
						ang[i] += vel[i] / 240;
					}
					if (Math.abs(vel[i]) > 0.002 || Math.abs(ang[i] - Math.round(ang[i] / SNAP) * SNAP) > 0.0005) busy = true;
				}
			const t = reduced ? 1 : (now - start) / 2400;
			const frac = weaveFrac(t, N);
			drawLace(ctx, warpOnly, (p) => [half + p[0] * k, half + p[1] * k], style, frac);
			for (let i = 0; i < N; i++) {
				const c = Math.cos(ang[i]), s = Math.sin(ang[i]);
				drawLace(ctx, perRing[i], (p) => [half + (p[0] * c - p[1] * s) * k, half + (p[0] * s + p[1] * c) * k], style, frac);
			}
			return busy || t < 1;
		});

		const angleOf = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
		};
		const down = (e: PointerEvent) => {
			dragging = true;
			lastA = angleOf(e);
			lastT = e.timeStamp;
			vel.fill(0);
			canvas.setPointerCapture(e.pointerId);
			canvas.style.cursor = 'grabbing';
			l.kick();
		};
		const move = (e: PointerEvent) => {
			if (!dragging) return;
			const a = angleOf(e);
			let d = a - lastA;
			if (d > Math.PI) d -= Math.PI * 2;
			if (d < -Math.PI) d += Math.PI * 2;
			const dt = Math.max(0.008, (e.timeStamp - lastT) / 1000);
			for (let i = 0; i < N; i++) {
				ang[i] += d * factor[i];
				vel[i] = vel[i] * 0.5 + ((d * factor[i]) / dt) * 0.5;
			}
			lastA = a;
			lastT = e.timeStamp;
			l.kick();
		};
		const up = (e: PointerEvent) => {
			if (!dragging) return;
			dragging = false;
			if (e.timeStamp - lastT > 80) vel.fill(0); // paused before letting go
			canvas.style.cursor = '';
			l.kick();
		};
		canvas.addEventListener('pointerdown', down);
		canvas.addEventListener('pointermove', move);
		canvas.addEventListener('pointerup', up);
		canvas.addEventListener('pointercancel', up);
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A ñandutí whose rings turn like dials"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: grab; touch-action: none; }
</style>
