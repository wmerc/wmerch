<script lang="ts">
	// One small wedge of pattern. Circle the center and it repeats around until
	// the whole lace exists.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, toPx, ease, reducedMotion } from '../../lib/laceCanvas';

	const WEDGES = 12; // with 48 threads and steps of 1–2, every motif repeats each 30°
	const lace = weave(512, { spokes: 48, rings: 9, accents: 2 });

	let canvas: HTMLCanvasElement;
	let done = $state(false);
	let restart = () => {};

	onMount(() => {
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = reducedMotion();
		const UNIT = (Math.PI * 2) / WEDGES, TOP = -Math.PI / 2;
		let reveal = 0, shown = 0, lastA: number | null = null, doneAt = 0;

		const sector = (ctx: CanvasRenderingContext2D, half: number, a0: number, a1: number, r = half) => {
			ctx.beginPath();
			ctx.moveTo(half, half);
			ctx.arc(half, half, r, TOP + a0, TOP + a1);
			ctx.closePath();
		};

		const l = loop(canvas, (ctx, size, now) => {
			const px = toPx(size), half = size / 2;
			shown += (reveal - shown) * (reduced ? 1 : 0.18);
			const full = shown > Math.PI * 2 - 0.01;
			const finish = done ? (reduced ? 1 : ease((now - doneAt) / 900)) : 0;

			// ghost of what's to come
			drawLace(ctx, lace, px, (s) => ({ stroke: c.thread, alpha: s.ring < 0 ? 0.05 : 0.07, width: 0.8 }));

			// the repeats so far
			ctx.save();
			sector(ctx, half, UNIT, UNIT + shown);
			ctx.clip();
			drawLace(ctx, lace, px, (s) => {
				const st = style(s);
				return st && s.accent && finish < 1 ? { ...st, stroke: c.thread, alpha: 0.7 + 0.25 * finish } : st;
			});
			ctx.restore();

			// the unit, in thread color until the lace is whole
			ctx.save();
			sector(ctx, half, 0, UNIT);
			ctx.clip();
			drawLace(ctx, lace, px, (s) =>
				s.ring < 0 ? { stroke: c.thread, alpha: 0.2, width: 0.75 } : { stroke: c.a, alpha: 1 - finish * 0.6, width: 1.5 },
			);
			if (finish > 0) drawLace(ctx, lace, px, (s) => ({ ...style(s)!, alpha: style(s)!.alpha * finish }));
			ctx.restore();
			if (finish < 1) {
				ctx.strokeStyle = c.a;
				ctx.globalAlpha = 0.5 * (1 - finish);
				ctx.setLineDash([3, 4]);
				ctx.lineWidth = 1;
				sector(ctx, half, 0, UNIT, half * 0.9);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.globalAlpha = 1;
			}

			if (full && !done) {
				done = true;
				doneAt = now;
			}
			return Math.abs(reveal - shown) > 0.001 || (done && finish < 1);
		});

		const angleOf = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			return Math.atan2(e.clientY - (r.top + r.height / 2), e.clientX - (r.left + r.width / 2));
		};
		canvas.addEventListener('pointermove', (e) => {
			const a = angleOf(e);
			if (lastA !== null) {
				let d = a - lastA;
				if (d > Math.PI) d -= Math.PI * 2;
				if (d < -Math.PI) d += Math.PI * 2;
				reveal = Math.min(Math.PI * 2, reveal + Math.abs(d));
				l.kick();
			}
			lastA = a;
		});
		canvas.addEventListener('pointerleave', () => (lastA = null));
		restart = () => {
			reveal = shown = 0;
			done = false;
			l.kick();
		};
		return l.destroy;
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="One wedge of a ñandutí that repeats as you circle it"></canvas>
	<p class="note" aria-live="polite">
		{#if done}One unit, repeated twelve times. <button onclick={() => restart()}>Start over</button>{:else}&nbsp;{/if}
	</p>
</div>

<style>
	.wrap { display: grid; gap: 8px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: crosshair; touch-action: none; }
	.note { margin: 0; text-align: center; font-size: 14px; color: var(--muted); }
	button { font: inherit; color: var(--ink); border: 0; background: none; padding: 0; text-decoration: underline; text-underline-offset: 3px; cursor: pointer; }
</style>
