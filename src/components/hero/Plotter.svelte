<script lang="ts">
	// A pen draws the lace as one continuous line, slowly. Progress is kept
	// between visits; a finished lace takes its color, then a new one starts.
	import { onMount } from 'svelte';
	import { weave, type Lace, type Pt } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;
	const KEY = 'plotter-v1';
	const DURATION = 60; // seconds per lace
	const HOLD = 6; // seconds to admire it before the next

	onMount(() => {
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		let saved = { seed: 1987, at: 0 };
		try {
			saved = { ...saved, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
		} catch {}

		let seed = saved.seed, lace: Lace, style = classicStyle(c), lens: number[] = [], total = 0;
		let drawn = 0; // in unit-space length
		const build = () => {
			lace = weave(seed, { spokes: 72, rings: 11, accents: 2 });
			style = classicStyle(c);
			lens = lace.rings.map((s) => s.pts.reduce((a, p, i) => (i ? a + Math.hypot(p[0] - s.pts[i - 1][0], p[1] - s.pts[i - 1][1]) : 0), 0));
			total = lens.reduce((a, b) => a + b, 0);
		};
		build();
		drawn = reduced ? total : Math.min(total, saved.at * total);
		let doneAt = drawn >= total ? performance.now() - (reduced ? 1e6 : 0) : Infinity;
		let lastSave = 0;

		const l = loop(canvas, (ctx, size, now, dt) => {
			const half = size / 2, k = half * 0.9;
			const px = (p: Pt): Pt => [half + p[0] * k, half + p[1] * k];
			if (drawn < total) {
				drawn = Math.min(total, drawn + (total / DURATION) * dt);
				if (drawn >= total) doneAt = now;
			}
			const color = doneAt === Infinity ? 0 : reduced ? 1 : ease((now - doneAt) / 1200);

			// which strand is the pen on?
			let acc = 0, cur = lace.rings.length, part = 0;
			for (let i = 0; i < lace.rings.length; i++) {
				if (acc + lens[i] > drawn) {
					cur = i;
					part = (drawn - acc) / (lens[i] || 1);
					break;
				}
				acc += lens[i];
			}

			drawLace(ctx, lace, px, (s) => {
				if (s.ring < 0) return { stroke: c.thread, alpha: 0.12, width: 0.7 };
				const idx = lace.rings.indexOf(s);
				const st = style(s)!;
				if (idx >= cur) return { stroke: c.thread, alpha: 0.06, width: 1 }; // still to come
				return s.accent ? { ...st, stroke: color > 0 ? st.stroke : c.thread, alpha: 0.7 + 0.25 * color } : st;
			});
			// redraw the strand in progress up to the pen
			let tip: Pt | null = null;
			if (cur < lace.rings.length && part > 0) {
				const s = lace.rings[cur];
				const n = Math.max(2, Math.ceil(s.pts.length * part));
				drawLace(ctx, { warp: [], rings: [s], ringCount: 1 }, px, () => ({ stroke: c.thread, alpha: 0.7, width: 1 }), () => n / s.pts.length);
				tip = s.pts[n - 1];
			}
			if (tip && !reduced) {
				const [x, y] = px(tip);
				ctx.fillStyle = c.a;
				ctx.beginPath();
				ctx.arc(x, y, 3.5, 0, Math.PI * 2);
				ctx.fill();
			}

			if (now - lastSave > 1000) {
				lastSave = now;
				try {
					localStorage.setItem(KEY, JSON.stringify({ seed, at: drawn / total }));
				} catch {}
			}
			// after a pause, start a new one
			if (!reduced && doneAt !== Infinity && now - doneAt > HOLD * 1000) {
				seed = (seed * 48271) % 2147483647;
				build();
				drawn = 0;
				doneAt = Infinity;
			}
			return !reduced;
		});
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A ñandutí being drawn by a pen, one line at a time"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; }
</style>
