<script lang="ts">
	// The finished lace; the pointer is a magnifier onto its construction:
	// guide circles, the threads, and the rule each ring follows.
	import { onMount } from 'svelte';
	import { weave, describeRule, type Pt } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, toPx, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
		const rules = lace.rules!;
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const ground = getComputedStyle(canvas).getPropertyValue('--ground').trim() || '#f7f7f4';
		const reduced = reducedMotion();
		const INSET = 0.9;

		let lens: Pt = [0.5, 0.5], target: Pt = [0.5, 0.5];
		const rad = { x: 0, v: 0, to: 0 };
		const start = performance.now();
		let labelFor: (typeof rules)[number] | null = null;

		const l = loop(canvas, (ctx, size, now, dt) => {
			const px = toPx(size, INSET), half = size / 2, k = half * INSET;
			const t = reduced ? 1 : (now - start) / 2600;
			drawLace(ctx, lace, px, style, weaveFrac(t, lace.ringCount));

			lens = [lens[0] + (target[0] - lens[0]) * 0.2, lens[1] + (target[1] - lens[1]) * 0.2];
			for (let s = 0; s < dt; s += 1 / 240) {
				rad.v += (-140 * (rad.x - rad.to) - 18 * rad.v) / 240;
				rad.x += rad.v / 240;
			}
			if (reduced) rad.x = rad.to;

			if (rad.x > 0.004) {
				const lx = lens[0] * size, ly = lens[1] * size, R = rad.x * size;
				ctx.save();
				ctx.beginPath();
				ctx.arc(lx, ly, R, 0, Math.PI * 2);
				ctx.clip();
				ctx.fillStyle = ground;
				ctx.fillRect(0, 0, size, size);

				// the construction: threads, guide circles, faint pattern
				drawLace(ctx, lace, px, (s) =>
					s.ring < 0 ? { stroke: c.thread, alpha: 0.45, width: 0.6 } : { stroke: c.thread, alpha: 0.18, width: 0.8 },
				);
				// which ring is under the lens's center?
				const dist = Math.hypot(lx - half, ly - half) / k;
				const hit = rules.find((r) => dist >= r.r0 && dist <= r.r1) ?? rules.reduce((a, r) => (Math.abs((r.r0 + r.r1) / 2 - dist) < Math.abs((a.r0 + a.r1) / 2 - dist) ? r : a));
				ctx.lineWidth = 0.8;
				for (const r of rules)
					for (const rr of [r.r0, r.r1]) {
						const on = r === hit;
						ctx.strokeStyle = on ? c.b : c.thread;
						ctx.globalAlpha = on ? 1 : 0.25;
						ctx.setLineDash(on ? [] : [3, 4]);
						ctx.beginPath();
						ctx.arc(half, half, rr * k, 0, Math.PI * 2);
						ctx.stroke();
					}
				ctx.setLineDash([]);
				ctx.globalAlpha = 1;
				drawLace(ctx, { ...lace, warp: [], rings: lace.rings.filter((s) => s.ring === hit.ring) }, px, () => ({ stroke: c.b, alpha: 1, width: 1.4 }));
				labelFor = hit;
				ctx.restore();
				ctx.strokeStyle = c.thread;
				ctx.globalAlpha = 0.35;
				ctx.lineWidth = 1;
				ctx.beginPath();
				ctx.arc(lx, ly, R, 0, Math.PI * 2);
				ctx.stroke();
				ctx.globalAlpha = 1;

				if (labelFor && rad.x > 0.12) {
					const text = describeRule(labelFor);
					ctx.font = '500 13px "Funnel Sans Variable", sans-serif';
					const w = ctx.measureText(text).width;
					const right = lx + R + 14 + w < size;
					const tx = right ? lx + R + 14 : lx - R - 14 - w;
					ctx.globalAlpha = Math.min(1, (rad.x - 0.12) / 0.06);
					ctx.fillStyle = ground;
					ctx.fillRect(tx - 6, ly - 12, w + 12, 24);
					ctx.fillStyle = c.thread;
					ctx.textBaseline = 'middle';
					ctx.fillText(text, tx, ly);
					ctx.strokeStyle = c.b;
					ctx.beginPath();
					ctx.moveTo(right ? lx + R : lx - R, ly);
					ctx.lineTo(right ? tx - 6 : tx + w + 6, ly);
					ctx.stroke();
					ctx.globalAlpha = 1;
				}
			}
			const moving = Math.abs(target[0] - lens[0]) + Math.abs(target[1] - lens[1]) > 0.001;
			return t < 1 || moving || Math.abs(rad.x - rad.to) > 0.001 || Math.abs(rad.v) > 0.001;
		});

		const at = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			target = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
		};
		const enter = (e: PointerEvent) => {
			at(e);
			if (rad.x < 0.01) lens = target;
			rad.to = 0.17;
			l.kick();
		};
		canvas.addEventListener('pointerenter', enter);
		canvas.addEventListener('pointerdown', enter);
		canvas.addEventListener('pointermove', (e) => (at(e), l.kick()));
		canvas.addEventListener('pointerleave', () => ((rad.to = 0), l.kick()));
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A finished ñandutí; your cursor shows how it's constructed"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: crosshair; touch-action: pan-y; }
</style>
