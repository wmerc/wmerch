<script lang="ts">
	// Exploded view: the rings start lifted apart into labeled layers; scrolling
	// settles them onto each other into one flat lace.
	import { onMount } from 'svelte';
	import { weave, describeRule } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, reducedMotion } from '../../lib/laceCanvas';

	let { greeting, headline }: { greeting: string; headline: string } = $props();
	let section: HTMLElement;
	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(1987, { spokes: 72, rings: 7, accents: 2 });
		const style = classicStyle(cssColors(canvas));
		const c = cssColors(canvas);
		const N = lace.ringCount;
		const layers = Array.from({ length: N }, (_, i) => ({
			warp: i === N - 1 ? lace.warp : [],
			rings: lace.rings.filter((s) => s.ring === i),
			ringCount: N,
		}));
		const reduced = reducedMotion();
		let p = 0, shown = 0;

		const ASPECT = 1.25; // extra room on the right for the labels
		const l = loop(canvas, (ctx, W) => {
			shown += (p - shown) * (reduced ? 1 : 0.2);
			const x = Math.min(1, shown / 0.9);
			const e = x * x * (3 - 2 * x); // settle evenly across the scroll
			const H = W / ASPECT, cx = W * 0.4, cy = H / 2;
			const k = H * (0.4 + 0.05 * e);
			const gap = H * 0.1 * (1 - e);
			const squash = 0.26 + 0.74 * e;
			const layerY = (i: number) => cy - ((N - 1) * gap) / 2 + i * gap;

			// shared axis while apart
			if (e < 1) {
				ctx.strokeStyle = c.thread;
				ctx.globalAlpha = 0.3 * (1 - e);
				ctx.setLineDash([2, 4]);
				ctx.beginPath();
				ctx.moveTo(cx, layerY(0) - H * 0.06);
				ctx.lineTo(cx, layerY(N - 1) + H * 0.06);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.globalAlpha = 1;
			}
			for (let i = N - 1; i >= 0; i--) {
				const y0 = layerY(i);
				drawLace(ctx, layers[i], (q) => [cx + q[0] * k, y0 + q[1] * k * squash], style);
			}
			// each layer named while apart
			if (e < 0.6) {
				ctx.font = '500 12px "Funnel Sans Variable", sans-serif';
				ctx.textBaseline = 'middle';
				ctx.fillStyle = c.thread;
				ctx.globalAlpha = 1 - e / 0.6;
				lace.rules!.forEach((r, i) => {
					ctx.fillText(describeRule(r), cx + r.r1 * k + 12, layerY(i));
				});
				ctx.globalAlpha = 1;
			}
			return Math.abs(p - shown) > 0.001;
		}, ASPECT);

		const onScroll = () => {
			const r = section.getBoundingClientRect();
			p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight)));
			l.kick();
		};
		addEventListener('scroll', onScroll, { passive: true });
		onScroll();
		return () => (removeEventListener('scroll', onScroll), l.destroy());
	});
</script>

<section bind:this={section} class="track">
	<div class="stage">
		<div class="inner">
			<div class="copy">
				<p class="greet">{greeting}</p>
				<p class="h1">{headline}</p>
			</div>
			<canvas bind:this={canvas} role="img" aria-label="A ñandutí taken apart into layers that settle together as you scroll"></canvas>
		</div>
	</div>
</section>

<style>
	.track { position: relative; height: 240svh; }
	.stage { position: sticky; top: 0; height: 100svh; display: grid; align-items: center; }
	.inner {
		width: 100%;
		max-width: var(--max);
		margin-inline: auto;
		padding-inline: var(--gutter);
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.3fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: center;
	}
	canvas { display: block; width: 100%; aspect-ratio: 1.25; margin-inline: auto; }
	@media (max-width: 860px) {
		.inner { grid-template-columns: 1fr; }
		canvas { width: 100%; }
	}
</style>
