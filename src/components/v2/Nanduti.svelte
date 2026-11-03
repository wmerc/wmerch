<script lang="ts">
	// Generative ñandutí — Paraguayan "spider web" lace. A fixed seed keeps the
	// pattern stable; each visit weaves one more ring (up to a cap).
	import { onMount } from 'svelte';

	let { seed = 1987, baseRings = 9, maxExtra = 5 } = $props();

	const PALETTE = ['#d63a6f', '#139a8e', '#e0a810', '#e46a22', '#4f9c35', '#7457c4', '#8a5a35'];
	const SPOKES = 72;
	const R_MAX = 480;

	let extra = $state(0);

	function rng(a: number) {
		return () => {
			a |= 0;
			a = (a + 0x6d2b79f5) | 0;
			let t = Math.imul(a ^ (a >>> 15), 1 | a);
			t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
			return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
		};
	}

	const pt = (r: number, a: number) => `${(r * Math.cos(a)).toFixed(1)} ${(r * Math.sin(a)).toFixed(1)}`;
	const ang = (i: number) => (i / SPOKES) * Math.PI * 2;

	type Band = { d: string; color: string; width: number; ring: number };

	function weave(count: number): Band[] {
		const rand = rng(seed);
		const bands: Band[] = [];
		let r = 34;
		for (let ring = 0; ring < count && r < R_MAX - 20; ring++) {
			const h = Math.min(14 + rand() * 24, R_MAX - r);
			const color = PALETTE[Math.floor(rand() * PALETTE.length)];
			const kind = Math.floor(rand() * 5);
			const step = [1, 2, 3, 4][Math.floor(rand() * 4)];
			let d = '';

			if (kind === 0) {
				// zigzag between two radii
				for (let i = 0; i <= SPOKES; i += step) d += `${i ? 'L' : 'M'}${pt((i / step) % 2 ? r + h : r, ang(i))}`;
			} else if (kind === 1) {
				// petals: arches between spokes
				for (let i = 0; i < SPOKES; i += step * 2) {
					const a0 = ang(i), a1 = ang(i + step * 2), am = (a0 + a1) / 2;
					d += `M${pt(r, a0)}Q${pt(r + h * 1.6, am)} ${pt(r, a1)}`;
				}
			} else if (kind === 2) {
				// diamond lattice: two offset zigzags
				for (const off of [0, 1]) {
					for (let i = 0; i <= SPOKES; i += step) d += `${i ? 'L' : 'M'}${pt((i / step + off) % 2 ? r + h : r, ang(i))}`;
				}
			} else if (kind === 3) {
				// leaves along spokes
				for (let i = 0; i < SPOKES; i += step * 2) {
					const a = ang(i), w = (Math.PI / SPOKES) * step;
					d += `M${pt(r, a)}Q${pt(r + h / 2, a - w)} ${pt(r + h, a)}Q${pt(r + h / 2, a + w)} ${pt(r, a)}`;
				}
			} else {
				// darned band: tight concentric threads
				for (let k = 0; k < 3; k++) {
					const rr = r + (h / 3) * k + h / 6;
					d += `M${pt(rr, 0)}A${rr} ${rr} 0 1 1 ${pt(rr, Math.PI)}A${rr} ${rr} 0 1 1 ${pt(rr, 0)}`;
				}
			}
			bands.push({ d, color, width: kind === 4 ? 1.2 : 1.6, ring });
			r += h + 2 + rand() * 6;
		}
		return bands;
	}

	let bands = $derived(weave(baseRings + extra));
	let outer = $derived(Math.min(R_MAX, 34 + (baseRings + extra) * 36));

	onMount(() => {
		try {
			const visits = Number(localStorage.getItem('nanduti-visits') ?? 0) + 1;
			localStorage.setItem('nanduti-visits', String(visits));
			extra = Math.min(maxExtra, visits - 1);
		} catch {}
	});
</script>

<svg class="nanduti" viewBox="-500 -500 1000 1000" aria-hidden="true">
	<g class="spin">
		{#each { length: SPOKES } as _, i}
			<line x1="0" y1="0" x2={outer * Math.cos(ang(i))} y2={outer * Math.sin(ang(i))} class="warp" />
		{/each}
		{#each bands as b (b.ring)}
			<path
				d={b.d}
				stroke={b.color}
				stroke-width={b.width}
				pathLength="1"
				style:animation-delay="{0.15 + b.ring * 0.22}s"
			/>
		{/each}
		<circle r="10" fill="none" stroke="#8a5a35" stroke-width="2" />
		<circle r="3" fill="#e0457b" />
	</g>
</svg>

<style>
	.nanduti {
		width: 100%;
		height: 100%;
		overflow: visible;
	}
	.spin {
		animation: spin 240s linear infinite;
		transform-origin: 0 0;
	}
	.warp {
		stroke: #8a5a35;
		stroke-opacity: 0.16;
		stroke-width: 0.8;
	}
	path {
		fill: none;
		stroke-linecap: round;
		stroke-linejoin: round;
		stroke-dasharray: 1;
		stroke-dashoffset: 1;
		animation: weave 2.4s cubic-bezier(0.6, 0, 0.2, 1) forwards;
	}
	@keyframes weave {
		to { stroke-dashoffset: 0; }
	}
	@keyframes spin {
		to { transform: rotate(360deg); }
	}
	@media (prefers-reduced-motion: reduce) {
		.spin { animation: none; }
		path { animation: none; stroke-dashoffset: 0; }
	}
</style>
