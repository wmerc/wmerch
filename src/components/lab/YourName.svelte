<script lang="ts">
	// Type a name; get a ñandutí no one else has.
	import { onMount } from 'svelte';
	import { weave, seedFrom, type Lace } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, toPx, weaveFrac, ease, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;
	let name = $state('');
	let kick = () => {};
	let reweave = (_: string) => {};

	onMount(() => {
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		const make = (text: string) => {
			const seed = seedFrom(text.trim().toLowerCase() || 'will merchan');
			const rings = 7 + (seed % 5);
			return { lace: weave(seed, { spokes: 48 + (seed % 3) * 12, rings, accents: 2 }), style: classicStyle(c), t0: performance.now() };
		};
		let cur = make('');
		let old: (typeof cur & { out: number }) | null = null;

		reweave = (text) => {
			old = { ...cur, out: performance.now() };
			cur = make(text);
			kick();
		};

		const l = loop(canvas, (ctx, size, now) => {
			const px = toPx(size);
			let busy = false;
			if (old) {
				const f = reduced ? 1 : (now - old.out) / 350;
				if (f < 1) {
					ctx.globalAlpha = 1;
					const s = 1 + ease(f) * 0.06;
					const half = size / 2;
					drawLace(ctx, old.lace, (p) => [half + (px(p)[0] - half) * s, half + (px(p)[1] - half) * s], (st) => {
						const base = old!.style(st);
						return base && { ...base, alpha: base.alpha * (1 - ease(f)) };
					});
					busy = true;
				} else old = null;
			}
			const t = reduced ? 1 : (now - cur.t0 - 150) / 2000;
			drawLace(ctx, cur.lace, px, cur.style, weaveFrac(Math.max(0, t), cur.lace.ringCount));
			return busy || t < 1;
		});
		kick = l.kick;
		return l.destroy;
	});

	let timer = 0;
	function input() {
		clearTimeout(timer);
		timer = window.setTimeout(() => reweave(name), 300);
	}
</script>

<div class="wrap">
	<canvas bind:this={canvas} role="img" aria-label="A ñandutí generated from {name || 'Will Merchan'}"></canvas>
	<label>
		<span>Weave one for your name</span>
		<input bind:value={name} oninput={input} placeholder="Your name" maxlength="40" autocomplete="off" />
	</label>
</div>

<style>
	.wrap { display: grid; gap: 12px; }
	canvas { display: block; width: 100%; aspect-ratio: 1; }
	label { display: grid; gap: 6px; justify-items: center; font-size: 14px; color: var(--muted); }
	input {
		width: min(260px, 100%);
		font: inherit;
		font-size: 16px;
		text-align: center;
		color: var(--ink);
		padding: 8px 4px;
		border: 0;
		border-bottom: 1.5px solid var(--line);
		background: transparent;
		outline: none;
		transition: border-color 0.2s;
	}
	input:focus { border-color: var(--accent-a); }
</style>
