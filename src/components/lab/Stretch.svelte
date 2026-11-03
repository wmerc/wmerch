<script lang="ts">
	// A real web: the lace rides on a spring mesh pinned at its rim.
	// Grab anywhere, pull, and let go.
	import { onMount } from 'svelte';
	import { weave, type Pt } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
		const style = classicStyle(cssColors(canvas));
		const reduced = reducedMotion();

		// mesh: NR rings × NS spokes, plus a center node; rim is pinned
		const NR = 12, NS = 36, R0 = 0.04, R1 = 1.0;
		const ringR = (i: number) => R0 + ((R1 - R0) * i) / (NR - 1);
		type Node = { x: number; y: number; px: number; py: number; pin: boolean };
		const nodes: Node[] = [];
		const id = (i: number, j: number) => 1 + i * NS + (((j % NS) + NS) % NS);
		nodes.push({ x: 0, y: 0, px: 0, py: 0, pin: false });
		for (let i = 0; i < NR; i++)
			for (let j = 0; j < NS; j++) {
				const a = (j / NS) * Math.PI * 2, r = ringR(i);
				nodes.push({ x: r * Math.cos(a), y: r * Math.sin(a), px: r * Math.cos(a), py: r * Math.sin(a), pin: i === NR - 1 });
			}
		const links: [number, number, number][] = [];
		const link = (a: number, b: number) =>
			links.push([a, b, Math.hypot(nodes[a].x - nodes[b].x, nodes[a].y - nodes[b].y)]);
		for (let j = 0; j < NS; j++) link(0, id(0, j));
		for (let i = 0; i < NR; i++)
			for (let j = 0; j < NS; j++) {
				link(id(i, j), id(i, j + 1));
				if (i < NR - 1) link(id(i, j), id(i + 1, j));
			}

		// bind every lace point to its mesh cell once
		type Bind = { a: number; b: number; c: number; d: number; u: number; v: number };
		const bind = (p: Pt): Bind => {
			const r = Math.hypot(p[0], p[1]);
			let th = Math.atan2(p[1], p[0]);
			if (th < 0) th += Math.PI * 2;
			const fj = (th / (Math.PI * 2)) * NS, j = Math.floor(fj), v = fj - j;
			if (r < R0) return { a: 0, b: 0, c: id(0, j), d: id(0, j + 1), u: r / R0, v };
			const fi = Math.min(NR - 1.0001, (r - R0) / ((R1 - R0) / (NR - 1))), i = Math.floor(fi);
			return { a: id(i, j), b: id(i, j + 1), c: id(i + 1, j), d: id(i + 1, j + 1), u: fi - i, v };
		};
		const binds = new Map<Pt, Bind>();
		for (const s of [...lace.warp, ...lace.rings]) for (const p of s.pts) binds.set(p, bind(p));

		const lerp = (A: Node, B: Node, t: number) => [A.x + (B.x - A.x) * t, A.y + (B.y - A.y) * t];
		let px = (p: Pt): Pt => p;
		const meshPt = (p: Pt): Pt => {
			const b = binds.get(p)!;
			const n0 = lerp(nodes[b.a], nodes[b.b], b.v), n1 = lerp(nodes[b.c], nodes[b.d], b.v);
			return px([n0[0] + (n1[0] - n0[0]) * b.u, n0[1] + (n1[1] - n0[1]) * b.u]);
		};

		let held = -1;
		let grab: Pt = [0, 0];
		const start = performance.now();

		const l = loop(canvas, (ctx, size, now, dt) => {
			const half = size / 2, k = half * 0.88;
			px = (p) => [half + p[0] * k, half + p[1] * k];

			// verlet
			let energy = 0;
			if (dt > 0) {
				for (let s = 0; s < 2; s++) {
					for (const n of nodes) {
						if (n.pin) continue;
						const vx = (n.x - n.px) * 0.94, vy = (n.y - n.py) * 0.94;
						n.px = n.x; n.py = n.y;
						n.x += vx; n.y += vy;
						energy += vx * vx + vy * vy;
					}
					if (held >= 0) {
						nodes[held].x = grab[0];
						nodes[held].y = grab[1];
					}
					for (let it = 0; it < 8; it++)
						for (const [a, b, rest] of links) {
							const A = nodes[a], B = nodes[b];
							const dx = B.x - A.x, dy = B.y - A.y, d = Math.hypot(dx, dy) || 1e-6;
							const diff = ((d - rest) / d) * 0.5;
							const wa = A.pin || a === held ? 0 : 1, wb = B.pin || b === held ? 0 : 1;
							const w = wa + wb || 1;
							A.x += dx * diff * (2 * wa / w); A.y += dy * diff * (2 * wa / w);
							B.x -= dx * diff * (2 * wb / w); B.y -= dy * diff * (2 * wb / w);
						}
				}
			}
			const t = reduced ? 1 : (now - start) / 2600;
			drawLace(ctx, lace, meshPt, style, weaveFrac(t, lace.ringCount));
			return t < 1 || held >= 0 || energy > 1e-7;
		});

		const unit = (e: PointerEvent): Pt => {
			const r = canvas.getBoundingClientRect(), k = 0.88;
			return [(((e.clientX - r.left) / r.width) * 2 - 1) / k, (((e.clientY - r.top) / r.height) * 2 - 1) / k];
		};
		const down = (e: PointerEvent) => {
			const p = unit(e);
			let best = -1, bd = 0.15;
			nodes.forEach((n, i) => {
				const d = Math.hypot(n.x - p[0], n.y - p[1]);
				if (!n.pin && d < bd) ((bd = d), (best = i));
			});
			if (best < 0) return;
			held = best;
			grab = p;
			canvas.setPointerCapture(e.pointerId);
			canvas.style.cursor = 'grabbing';
			l.kick();
		};
		const move = (e: PointerEvent) => {
			if (held < 0) return;
			const p = unit(e), r = Math.hypot(p[0], p[1]), max = 1.25;
			grab = r > max ? [(p[0] / r) * max, (p[1] / r) * max] : p;
			l.kick();
		};
		const up = () => {
			held = -1;
			canvas.style.cursor = '';
			l.kick();
		};
		canvas.addEventListener('pointerdown', down);
		canvas.addEventListener('pointermove', move);
		canvas.addEventListener('pointerup', up);
		canvas.addEventListener('pointercancel', up);
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A ñandutí you can grab and stretch"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: grab; touch-action: none; }
</style>
