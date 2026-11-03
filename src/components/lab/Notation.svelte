<script lang="ts">
	// The lace beside its written pattern. Point at a ring to find its rule;
	// point at a rule to find its ring.
	import { onMount } from 'svelte';
	import { weave, describeRule } from '../../lib/nanduti';
	import { loop, cssColors, drawLace, toPx, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	const lace = weave(1987, { spokes: 72, rings: 11, accents: 0 });
	const rules = lace.rules!;
	const INSET = 0.9;

	let canvas: HTMLCanvasElement;
	let active = $state(-1);
	let kick = () => {};

	$effect(() => {
		active;
		kick();
	});

	onMount(() => {
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		const start = performance.now();
		const l = loop(canvas, (ctx, size, now) => {
			const t = reduced ? 1 : (now - start) / 2600;
			drawLace(
				ctx,
				lace,
				toPx(size, INSET),
				(s) => {
					if (s.ring < 0) return { stroke: c.thread, alpha: 0.14, width: 0.75 };
					if (active < 0) return { stroke: c.thread, alpha: 0.7, width: 1 };
					return s.ring === active ? { stroke: c.a, alpha: 1, width: 1.9 } : { stroke: c.thread, alpha: 0.18, width: 1 };
				},
				weaveFrac(t, lace.ringCount),
			);
			return t < 1;
		});
		kick = l.kick;

		canvas.addEventListener('pointermove', (e) => {
			const r = canvas.getBoundingClientRect();
			const d = Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) / ((r.width / 2) * INSET);
			active = rules.findIndex((rule) => d >= rule.r0 - 0.01 && d <= rule.r1 + 0.02);
		});
		canvas.addEventListener('pointerleave', () => (active = -1));
		return l.destroy;
	});
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="A ñandutí and the pattern that makes it"></canvas>
	<div class="pattern">
		<p class="head">{lace.spokes} threads from one center, then:</p>
		<ol>
			{#each rules as rule (rule.ring)}
				<li>
					<button
						class:on={active === rule.ring}
						onpointerenter={() => (active = rule.ring)}
						onpointerleave={() => (active = -1)}
						onfocus={() => (active = rule.ring)}
						onblur={() => (active = -1)}
					>
						{describeRule(rule)}
					</button>
				</li>
			{/each}
		</ol>
	</div>
</div>

<style>
	.wrap { display: grid; gap: 16px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: crosshair; }
	.pattern { font-size: 14px; color: var(--muted); }
	.head { margin: 0 0 6px; }
	ol {
		margin: 0;
		padding-left: 1.6em;
		columns: 2;
		column-gap: 24px;
	}
	li { break-inside: avoid; }
	li::marker { color: var(--muted); font-variant-numeric: tabular-nums; }
	button {
		font: inherit;
		color: var(--ink);
		padding: 2px 0;
		border: 0;
		background: none;
		cursor: default;
		text-align: left;
		text-decoration: underline;
		text-decoration-color: transparent;
		text-underline-offset: 3px;
		transition: color 0.15s, text-decoration-color 0.15s;
	}
	button.on { color: var(--accent-a); text-decoration-color: currentColor; }
</style>
