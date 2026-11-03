<script lang="ts">
	// The lace as a grid of pieces. They drop in one at a time; the last few
	// wait for you to place them. Finishing the grid brings the color in.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;
	let left = $state(0);

	onMount(() => {
		const G = 6;
		const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = reducedMotion();
		const held = new Set([8, 16, 19, 27, 22]); // pieces left for the visitor
		const placedAt = new Array(G * G).fill(Infinity);
		const t0 = performance.now() + 300;
		let order = 0;
		for (let i = 0; i < G * G; i++) if (!held.has(i)) placedAt[i] = reduced ? 0 : t0 + order++ * 55;
		left = held.size;
		let completeAt = Infinity;
		let hover = -1;
		let geom = { x0: 0, y0: 0, cell: 0 };

		const l = loop(canvas, (ctx, size, now) => {
			const side = size * 0.94, x0 = (size - side) / 2, y0 = x0, cell = side / G, gut = 4;
			geom = { x0, y0, cell };
			const k = (side / 2) * 0.97, cx = size / 2, cy = size / 2;
			const color = completeAt === Infinity ? 0 : reduced ? 1 : ease((now - completeAt) / 900);
			let busy = color > 0 && color < 1;
			for (let i = 0; i < G * G; i++) {
				const r = Math.floor(i / G), q = i % G;
				const x = x0 + q * cell + gut, y = y0 + r * cell + gut, w = cell - gut * 2;
				const f = now < placedAt[i] ? 0 : reduced ? 1 : ease((now - placedAt[i]) / 380);
				if (placedAt[i] === Infinity || f === 0) {
					ctx.strokeStyle = i === hover ? c.a : c.thread;
					ctx.globalAlpha = i === hover ? 0.8 : 0.2;
					ctx.setLineDash([3, 4]);
					ctx.strokeRect(x, y, w, w);
					ctx.setLineDash([]);
					ctx.globalAlpha = 1;
					if (placedAt[i] !== Infinity) busy = true;
					continue;
				}
				if (f < 1) busy = true;
				const dy = (1 - f) * -18;
				ctx.save();
				ctx.globalAlpha = f;
				ctx.beginPath();
				ctx.rect(x, y + dy, w, w);
				ctx.clip();
				drawLace(ctx, lace, (p) => [cx + p[0] * k, cy + p[1] * k + dy], (s) => {
					const st = style(s)!;
					return s.accent ? { ...st, stroke: color > 0 ? st.stroke : c.thread, alpha: (0.7 + 0.25 * color) * f, width: 1 + 0.4 * color } : { ...st, alpha: st.alpha * f };
				});
				ctx.restore();
			}
			return busy;
		});

		const cellAt = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			const x = e.clientX - r.left - geom.x0, y = e.clientY - r.top - geom.y0;
			const q = Math.floor(x / geom.cell), row = Math.floor(y / geom.cell);
			return q >= 0 && q < G && row >= 0 && row < G ? row * G + q : -1;
		};
		canvas.addEventListener('pointermove', (e) => {
			const i = cellAt(e);
			const next = i >= 0 && placedAt[i] === Infinity ? i : -1;
			canvas.style.cursor = next >= 0 ? 'pointer' : '';
			if (next !== hover) ((hover = next), l.kick());
		});
		canvas.addEventListener('pointerleave', () => ((hover = -1), l.kick()));
		canvas.addEventListener('click', (e) => {
			const i = cellAt(e as PointerEvent);
			if (i < 0 || placedAt[i] !== Infinity) return;
			placedAt[i] = performance.now();
			left -= 1;
			hover = -1;
			canvas.style.cursor = '';
			if (left === 0) completeAt = performance.now() + 380;
			l.kick();
		});
		return l.destroy;
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="A ñandutí as a grid of pieces, {left} left to place"></canvas>
	<p class="note" aria-live="polite">{left ? `${left} pieces left. Click an empty slot to place one.` : 'Every piece in place.'}</p>
</div>

<style>
	.wrap { display: grid; gap: 8px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; }
	.note { margin: 0; text-align: center; font-size: 14px; color: var(--muted); }
</style>
