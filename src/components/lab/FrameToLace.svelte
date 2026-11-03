<script lang="ts">
	// Scroll through how a ñandutí is made: thread strung to pins on a frame,
	// rings worked one rule at a time, then cut free.
	import { onMount } from 'svelte';
	import { weave } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease } from '../../lib/laceCanvas';

	let { greeting, headline }: { greeting: string; headline: string } = $props();

	const steps = [
		'Thread is stretched from a center point to pins around a frame.',
		'The pattern is worked ring by ring, each ring following one simple rule.',
		'Cut free, it holds its shape.',
	];
	const SPOKES = 48;
	const lace = weave(1961, { spokes: SPOKES, rings: 9, accents: 2 });
	const N = lace.ringCount;
	const clamp = (x: number) => Math.min(1, Math.max(0, x));

	let section: HTMLElement;
	let canvas: HTMLCanvasElement;
	let step = $state(0);

	onMount(() => {
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		let p = 0;

		const l = loop(canvas, (ctx, size) => {
			const q = reduced ? 1 : p;
			const s1 = clamp(q / 0.18), s2 = clamp((q - 0.2) / 0.55), s3 = ease(clamp((q - 0.8) / 0.15));
			const half = size / 2, frameIn = half * 0.94;
			const k = half * (0.6 + 0.3 * s3); // freed lace eases up to full size

			// frame, pins, and the warp stretched out to them
			if (s3 < 1) {
				ctx.strokeStyle = c.thread;
				ctx.lineWidth = 1;
				ctx.globalAlpha = 0.5 * ease(s1 * 2) * (1 - s3);
				ctx.beginPath();
				ctx.roundRect(half - frameIn, half - frameIn, frameIn * 2, frameIn * 2, 6);
				ctx.stroke();
				for (let i = 0; i < SPOKES; i++) {
					const a = (i / SPOKES) * Math.PI * 2, cx = Math.cos(a), sy = Math.sin(a);
					const d = frameIn / Math.max(Math.abs(cx), Math.abs(sy));
					const reach = ease(clamp(s1 * 1.6 - (i / SPOKES) * 0.6)); // threads strung one after another
					ctx.globalAlpha = 0.6 * (1 - s3) * (reach > 0 ? 1 : 0);
					ctx.fillStyle = c.thread;
					ctx.beginPath();
					ctx.arc(half + cx * d, half + sy * d, 1.6, 0, Math.PI * 2);
					ctx.fill();
					ctx.globalAlpha = 0.2 * (1 - s3);
					ctx.beginPath();
					ctx.moveTo(half, half);
					ctx.lineTo(half + cx * d * reach, half + sy * d * reach);
					ctx.stroke();
				}
				ctx.globalAlpha = 1;
			}

			drawLace(
				ctx,
				{ ...lace, warp: s3 > 0 ? lace.warp : [] },
				(pt) => [half + pt[0] * k, half + pt[1] * k],
				(s) => {
					if (s.ring < 0) return { stroke: c.thread, alpha: 0.16 * s3, width: 0.75 };
					const st = style(s)!;
					return s.accent ? { ...st, stroke: s3 > 0 ? st.stroke : c.thread, alpha: s3 > 0 ? 0.7 + 0.25 * s3 : 0.7, width: 1 + 0.4 * s3 } : st;
				},
				(s) => (s.ring < 0 ? 1 : ease(clamp(s2 * N - s.ring))),
			);
			return false;
		});

		const onScroll = () => {
			const r = section.getBoundingClientRect();
			p = clamp(-r.top / Math.max(1, r.height - innerHeight));
			step = p < 0.2 ? 0 : p < 0.8 ? 1 : 2;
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
				<ol class="steps">
					{#each steps as text, i}
						<li class:on={step === i}>{text}</li>
					{/each}
				</ol>
			</div>
			<canvas bind:this={canvas} role="img" aria-label="A ñandutí being made on its frame"></canvas>
		</div>
	</div>
</section>

<style>
	.track { position: relative; height: 320svh; }
	.stage { position: sticky; top: 0; height: 100svh; display: grid; align-items: center; }
	.inner {
		width: 100%;
		max-width: var(--max);
		margin-inline: auto;
		padding-inline: var(--gutter);
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: clamp(24px, 4vw, 64px);
		align-items: center;
	}
	canvas { display: block; width: 100%; max-height: 82svh; aspect-ratio: 1; margin-inline: auto; }
	.steps {
		margin: 36px 0 0;
		padding-left: 1.3em;
		max-width: 38ch;
		display: grid;
		gap: 8px;
		font-size: 15px;
		color: var(--muted);
	}
	.steps li { opacity: 0.45; transition: opacity 0.4s, color 0.4s; }
	.steps li.on { opacity: 1; color: var(--ink); }
	@media (max-width: 860px) {
		.inner { grid-template-columns: 1fr; }
		canvas { max-height: 46svh; width: auto; }
		.steps { margin-top: 16px; font-size: 14px; }
	}
</style>
