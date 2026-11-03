<script lang="ts">
	// Quick-launch dock with the webOS "wave": icons rise in an arc that follows
	// your pointer. The last icon opens the full Playground launcher.
	import { tick } from 'svelte';
	import type { Experiment } from '../../data/v2';

	let { experiments }: { experiments: Experiment[] } = $props();

	const quick = $derived(experiments.slice(0, 4));
	let dockEl: HTMLDivElement;
	let lifts: number[] = $state([0, 0, 0, 0, 0]);
	let hot = $state(-1);
	let full = $state(false);
	let launcherEl: HTMLDivElement | undefined = $state();

	function wave(e: PointerEvent) {
		const icons = dockEl.querySelectorAll<HTMLElement>('.dock-icon');
		let best = -1, bestD = Infinity;
		lifts = [...icons].map((el, i) => {
			const r = el.getBoundingClientRect();
			const d = Math.abs(e.clientX - (r.left + r.width / 2));
			if (d < bestD) ((bestD = d), (best = i));
			return Math.exp(-((d / 90) ** 2));
		});
		hot = bestD < 60 ? best : -1;
	}
	function calm() {
		lifts = lifts.map(() => 0);
		hot = -1;
	}

	async function openFull() {
		calm();
		full = true;
		await tick();
		launcherEl?.focus();
	}

	// ripple outward from where the dock sits (bottom center)
	function delay(i: number, cols: number) {
		const rows = Math.ceil(experiments.length / cols);
		const c = i % cols, r = Math.floor(i / cols);
		return Math.hypot(c - (cols - 1) / 2, rows - r) * 55;
	}
	let w = $state(1024);
	let cols = $derived(w < 640 ? 3 : 4);
</script>

<svelte:window bind:innerWidth={w} />

<nav class="dock-wrap" aria-label="Playground quick launch">
	<div class="dock" bind:this={dockEl} onpointermove={wave} onpointerleave={calm}>
		{#each quick as x, i (x.id)}
			<a
				class="dock-icon"
				href={x.href}
				style="--h: {x.hue}; --g: {lifts[i] ?? 0}"
				aria-label="{x.name}: {x.tagline}"
			>
				<span class="icon">{x.glyph}</span>
				{#if hot === i}<span class="label">{x.name}</span>{/if}
			</a>
		{/each}
		<button class="dock-icon" style="--g: {lifts[4] ?? 0}" onclick={openFull} aria-label="Open the Playground">
			<span class="icon grid"><i></i><i></i><i></i><i></i></span>
			{#if hot === 4}<span class="label">Playground</span>{/if}
		</button>
	</div>
	<span class="gesture" aria-hidden="true"></span>
</nav>

{#if full}
	<div
		class="launcher"
		bind:this={launcherEl}
		role="dialog"
		aria-modal="true"
		aria-label="Playground"
		tabindex="-1"
		onkeydown={(e) => e.key === 'Escape' && (full = false)}
		onclick={(e) => e.target === e.currentTarget && (full = false)}
	>
		<header>
			<h2>Playground</h2>
			<p>Small things I've built, mostly with AI, mostly for fun.</p>
		</header>
		<ul style="--cols: {cols}">
			{#each experiments as x, i (x.id)}
				<li style="--h: {x.hue}; animation-delay: {delay(i, cols)}ms">
					<a href={x.href}>
						<span class="icon">{x.glyph}</span>
						<strong>{x.name}</strong>
						<span class="tag">{x.tagline}</span>
					</a>
				</li>
			{/each}
		</ul>
		<button class="done" onclick={() => (full = false)}>Done</button>
	</div>
{/if}

<style>
	.dock-wrap {
		position: fixed;
		left: 0;
		right: 0;
		bottom: 0;
		z-index: 300;
		display: grid;
		justify-items: center;
		gap: 10px;
		padding-bottom: calc(16px + env(safe-area-inset-bottom, 0px));
		pointer-events: none;
	}
	.dock {
		pointer-events: auto;
		display: flex;
		align-items: flex-end;
		gap: 14px;
		padding: 10px 20px 12px;
		border-radius: 20px;
		/* woven toquilla straw (the Ecuadorian "Panama" hat), with a stitched hem */
		background:
			repeating-linear-gradient(45deg, rgba(255, 245, 220, 0.28) 0 3px, rgba(120, 80, 30, 0.1) 3px 6px),
			repeating-linear-gradient(-45deg, rgba(255, 245, 220, 0.18) 0 3px, rgba(120, 80, 30, 0.12) 3px 6px),
			linear-gradient(to bottom, #e6cb92, #cfa865);
		outline: 1.5px dashed rgba(110, 70, 25, 0.5);
		outline-offset: -6px;
		box-shadow:
			0 1px 0 rgba(255, 255, 255, 0.6) inset,
			0 -2px 0 rgba(110, 70, 25, 0.25) inset,
			0 0 0 1px rgba(110, 70, 25, 0.35),
			0 14px 28px -8px rgba(80, 50, 20, 0.45);
	}
	.dock-icon {
		--g: 0;
		position: relative;
		display: block;
		padding: 0;
		border: 0;
		background: none;
		cursor: pointer;
		text-decoration: none;
		transform: translateY(calc(var(--g) * -22px)) scale(calc(1 + var(--g) * 0.38));
		transform-origin: 50% 100%;
		transition: transform 0.16s cubic-bezier(0.3, 1.4, 0.5, 1);
	}
	.icon {
		width: 48px;
		height: 48px;
		display: grid;
		place-items: center;
		border-radius: 13px;
		font-size: 19px;
		font-weight: 700;
		color: #fff;
		text-shadow: 0 -1px 0 rgba(0, 0, 0, 0.3);
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.45), rgba(255, 255, 255, 0.08) 50%, rgba(0, 0, 0, 0) 51%),
			linear-gradient(to bottom, hsl(var(--h) 70% 58%), hsl(var(--h) 65% 38%));
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.5) inset, 0 3px 6px rgba(0, 0, 0, 0.45);
	}
	.icon.grid {
		grid-template-columns: repeat(2, 9px);
		gap: 5px;
		place-content: center;
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0.05) 50%, rgba(0, 0, 0, 0) 51%),
			linear-gradient(to bottom, #57514a, #2a2622);
	}
	.icon.grid i {
		width: 9px;
		height: 9px;
		border-radius: 3px;
		background: #f3ead8;
	}
	.label {
		position: absolute;
		bottom: calc(100% + 8px);
		left: 50%;
		translate: -50% 0;
		white-space: nowrap;
		font-size: 11px;
		font-weight: 600;
		color: #fff;
		padding: 3px 9px;
		border-radius: 99px;
		background: linear-gradient(#4a4038, #231d18);
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.2) inset, 0 2px 6px rgba(0, 0, 0, 0.3);
		transform: scale(calc(1 / (1 + var(--g) * 0.38)));
	}
	.gesture {
		width: 64px;
		height: 4px;
		border-radius: 99px;
		/* the Palm Pre's gesture light, set into a groove */
		background: linear-gradient(#ffe9a8, #f2b630);
		box-shadow: 0 0 0 2px rgba(110, 80, 40, 0.18), 0 1px 0 2px rgba(255, 255, 255, 0.7), 0 0 14px 3px rgba(242, 170, 40, 0.6);
		opacity: 0.85;
		animation: breathe 4s ease-in-out infinite;
	}
	@keyframes breathe {
		50% { opacity: 0.45; }
	}

	/* ---- full launcher ---- */
	.launcher {
		position: fixed;
		inset: 0;
		z-index: 900;
		overflow-y: auto;
		padding: 72px 20px 120px;
		/* dark linen, like early iOS folders and notification center */
		background:
			repeating-linear-gradient(0deg, rgba(255, 255, 255, 0.025) 0 1px, transparent 1px 2px),
			repeating-linear-gradient(90deg, rgba(0, 0, 0, 0.12) 0 1px, transparent 1px 3px),
			radial-gradient(ellipse at 50% 30%, rgba(62, 55, 49, 0.97), rgba(30, 26, 23, 0.98));
		box-shadow: inset 0 8px 16px -8px rgba(0, 0, 0, 0.8);
		color: #f3ead8;
		outline: none;
		animation: fade 0.25s ease-out;
	}
	header { max-width: 720px; margin: 0 auto 36px; text-align: center; }
	h2 { margin: 0; font-size: 40px; font-weight: 300; letter-spacing: -0.01em; text-shadow: 0 -1px 0 #000; }
	header p { margin: 8px 0 0; color: rgba(243, 234, 216, 0.6); }
	ul {
		list-style: none;
		margin: 0 auto;
		padding: 0;
		max-width: 720px;
		display: grid;
		grid-template-columns: repeat(var(--cols), 1fr);
		gap: 34px 16px;
	}
	li { animation: rise 0.55s cubic-bezier(0.3, 1.5, 0.5, 1) both; }
	li a {
		display: grid;
		justify-items: center;
		gap: 4px;
		text-align: center;
		color: inherit;
		text-decoration: none;
	}
	li .icon { width: 64px; height: 64px; font-size: 24px; border-radius: 17px; margin-bottom: 6px; }
	li a:hover .icon, li a:focus-visible .icon { transform: translateY(-3px); transition: transform 0.2s; }
	li strong { font-size: 13.5px; font-weight: 600; text-shadow: 0 1px 1px #000; }
	.tag { font-size: 12px; color: rgba(243, 234, 216, 0.55); }
	.done {
		position: fixed;
		top: 40px;
		right: 16px;
		font: inherit;
		font-size: 13px;
		color: #f3ead8;
		padding: 6px 14px;
		border-radius: 8px;
		border: 1px solid #000;
		background: linear-gradient(rgba(255, 255, 255, 0.18), rgba(255, 255, 255, 0.04));
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.15) inset, 0 1px 0 rgba(255, 255, 255, 0.08);
		cursor: pointer;
	}
	@keyframes rise {
		from { opacity: 0; transform: translateY(60px) scale(0.6); }
	}
	@keyframes fade {
		from { opacity: 0; }
	}
	@media (prefers-reduced-motion: reduce) {
		.dock-icon { transition: none; transform: none; }
		li, .launcher, .gesture { animation: none; }
	}
</style>
