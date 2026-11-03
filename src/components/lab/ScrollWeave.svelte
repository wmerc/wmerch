<script lang="ts">
	// The hero pins while you scroll; scrolling weaves the lace ring by ring and
	// turns it. The lace is oversized and cropped by the page edge.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	let { greeting, headline }: { greeting: string; headline: string } = $props();
	let section: HTMLElement;
	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(4242, { spokes: 96, rings: 13, accents: 2 });
		const style = classicStyle(cssColors(canvas));
		const reduced = reducedMotion();
		let p = 0;

		const l = loop(canvas, (ctx, size) => {
			const half = size / 2, k = half * 0.95, a = reduced ? 0 : p * 0.7;
			const c = Math.cos(a), s = Math.sin(a);
			drawLace(ctx, lace, (q) => [half + (q[0] * c - q[1] * s) * k, half + (q[0] * s + q[1] * c) * k], style, weaveFrac(reduced ? 1 : 0.12 + p * 1.0, lace.ringCount));
			return false;
		});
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
		<div class="copy">
			<p class="greet">{greeting}</p>
			<p class="h1">{headline}</p>
		</div>
		<canvas bind:this={canvas} role="img" aria-label="A large ñandutí that weaves as you scroll"></canvas>
	</div>
</section>

<style>
	.track { position: relative; height: 230svh; }
	.stage {
		position: sticky;
		top: 0;
		height: 100svh;
		overflow: hidden;
		display: grid;
		align-items: center;
	}
	.copy {
		position: relative;
		z-index: 1;
		width: 100%;
		max-width: var(--max);
		margin-inline: auto;
		padding-inline: var(--gutter);
	}
	.copy > * { max-width: 11ch; }
	.greet { max-width: none; }
	canvas {
		position: absolute;
		top: 50%;
		right: -38vh;
		width: 135vh;
		aspect-ratio: 1;
		translate: 0 -50%;
		pointer-events: none;
	}
	@media (max-width: 860px) {
		canvas { right: -60vw; width: 150vw; opacity: 0.5; }
	}
</style>
