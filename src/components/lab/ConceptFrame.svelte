<script lang="ts">
	// Still frames for the headline + ñandutí concept board.
	import { onMount } from 'svelte';
	import { weave, describeRule, type Pt } from '../../lib/nanduti';
	import { cssColors, classicStyle, drawLace } from '../../lib/laceCanvas';

	type Kind = 'exploded' | 'tiles' | 'structure' | 'family' | 'plotter' | 'specimen';
	let { kind, aspect = 1 }: { kind: Kind; aspect?: number } = $props();
	let canvas: HTMLCanvasElement;

	onMount(() => {
		const c = cssColors(canvas);
		const ctx = canvas.getContext('2d')!;
		const font = (px: number, w = 500) => `${w} ${px}px "Funnel Sans Variable", sans-serif`;

		const draw = () => {
			const dpr = Math.min(2, devicePixelRatio || 1);
			const W = canvas.clientWidth, H = W / aspect;
			canvas.width = Math.round(W * dpr);
			canvas.height = Math.round(H * dpr);
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, W, H);
			ctx.lineCap = ctx.lineJoin = 'round';
			const S = Math.min(W, H), cx = W / 2, cy = H / 2;

			if (kind === 'exploded') {
				// the rings lifted apart into layers, like an exploded product drawing
				const lace = weave(1987, { spokes: 72, rings: 7, accents: 2 });
				const style = classicStyle(c);
				const N = lace.ringCount, k = S * 0.46, gap = S * 0.1, squash = 0.26;
				// inner ring on top, outer ring (with the warp) at the bottom
				const layerY = (i: number) => cy - ((N - 1) * gap) / 2 + i * gap;
				// the shared axis
				ctx.strokeStyle = c.thread;
				ctx.globalAlpha = 0.3;
				ctx.setLineDash([2, 4]);
				ctx.beginPath();
				ctx.moveTo(cx, layerY(0) - gap);
				ctx.lineTo(cx, layerY(N - 1) + gap);
				ctx.stroke();
				ctx.setLineDash([]);
				ctx.globalAlpha = 1;
				for (let i = N - 1; i >= 0; i--) {
					const y0 = layerY(i);
					drawLace(ctx, { warp: i === N - 1 ? lace.warp : [], rings: lace.rings.filter((s) => s.ring === i), ringCount: N }, (p) => [cx + p[0] * k, y0 + p[1] * k * squash], style);
				}
			}

			if (kind === 'tiles') {
				// the lace cut into a grid of pieces, a few still being placed
				const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
				const style = classicStyle(c);
				const G = 6, side = S * 0.92, x0 = cx - side / 2, y0 = cy - side / 2, cell = side / G, gut = 4;
				const missing = new Set(['0,5', '1,4', '5,0', '5,1', '4,5']);
				const k = (side / 2) * 0.97;
				for (let r = 0; r < G; r++)
					for (let q = 0; q < G; q++) {
						const key = `${r},${q}`;
						const x = x0 + q * cell, y = y0 + r * cell;
						if (missing.has(key)) {
							ctx.strokeStyle = c.thread;
							ctx.globalAlpha = 0.18;
							ctx.setLineDash([3, 4]);
							ctx.strokeRect(x + gut, y + gut, cell - gut * 2, cell - gut * 2);
							ctx.setLineDash([]);
							ctx.globalAlpha = 1;
							continue;
						}
						ctx.save();
						ctx.beginPath();
						ctx.rect(x + gut, y + gut, cell - gut * 2, cell - gut * 2);
						ctx.clip();
						drawLace(ctx, lace, (p) => [cx + p[0] * k, cy + p[1] * k], style);
						ctx.restore();
					}
			}

			if (kind === 'structure') {
				// only the structure is drawn; one ring is finished
				const lace = weave(1987, { spokes: 72, rings: 11, accents: 0 });
				const k = S * 0.45;
				const shown = lace.rules!.find((r) => r.ring >= 4 && r.kind !== 'darning')?.ring ?? 5;
				const done = new Set([0, shown]);
				drawLace(ctx, lace, (p) => [cx + p[0] * k, cy + p[1] * k], (s) =>
					s.ring < 0 ? { stroke: c.thread, alpha: 0.25, width: 0.7 } : done.has(s.ring) ? { stroke: s.ring === shown ? c.a : c.thread, alpha: 0.95, width: 1.4 } : null,
				);
				ctx.strokeStyle = c.thread;
				ctx.globalAlpha = 0.3;
				ctx.setLineDash([3, 4]);
				ctx.lineWidth = 0.8;
				for (const r of lace.rules!) {
					ctx.beginPath();
					ctx.arc(cx, cy, r.r1 * k, 0, Math.PI * 2);
					ctx.stroke();
				}
				ctx.setLineDash([]);
				ctx.globalAlpha = 1;
			}

			if (kind === 'family') {
				// one set of rules, many outcomes
				const cols = 4, rows = 3, gx = W / cols, gy = H / rows, k = Math.min(gx, gy) * 0.4;
				for (let i = 0; i < cols * rows; i++) {
					const lace = weave(300 + i * 17, { spokes: 48, rings: 6, accents: i === 5 ? 2 : 0 });
					const x = gx * (i % cols) + gx / 2, y = gy * Math.floor(i / cols) + gy / 2;
					const style = classicStyle(c);
					drawLace(ctx, lace, (p) => [x + p[0] * k, y + p[1] * k], (s) => {
						const st = style(s)!;
						return i === 5 ? st : { ...st, stroke: c.thread, alpha: st.alpha * 0.55, width: 0.8 };
					});
				}
			}

			if (kind === 'plotter') {
				// drawn as one line, still in progress
				const lace = weave(1987, { spokes: 72, rings: 11, accents: 0 });
				const k = S * 0.45, current = 6, part = 0.58;
				let tip: Pt | null = null;
				const strands = lace.rings.filter((s) => s.ring === current);
				const cut = Math.floor(strands.length * part);
				drawLace(ctx, lace, (p) => [cx + p[0] * k, cy + p[1] * k], (s) =>
					s.ring < 0 ? { stroke: c.thread, alpha: 0.12, width: 0.7 } : { stroke: c.thread, alpha: s.ring <= current ? 0.75 : 0.07, width: 1 },
					(s) => {
						if (s.ring !== current) return 1;
						const idx = strands.indexOf(s);
						if (strands.length === 1) {
							tip = s.pts[Math.floor(s.pts.length * part) - 1];
							return part;
						}
						if (idx === cut) tip = s.pts[s.pts.length - 1];
						return idx <= cut ? 1 : 0;
					},
				);
				if (tip) {
					ctx.fillStyle = c.a;
					ctx.beginPath();
					ctx.arc(cx + tip[0] * k, cy + tip[1] * k, 4, 0, Math.PI * 2);
					ctx.fill();
				}
			}

			if (kind === 'specimen') {
				// a finished lace, annotated like a technical drawing
				const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
				const style = classicStyle(c);
				const k = H * 0.42, lx = H * 0.46;
				drawLace(ctx, lace, (p) => [lx + p[0] * k, cy + p[1] * k], style);
				const rules = lace.rules!;
				const picks = [
					{ text: `${lace.spokes} threads from one center`, r: 0.02, ang: -0.95 },
					{ text: describeRule(rules[2]), r: (rules[2].r0 + rules[2].r1) / 2, ang: -0.45 },
					{ text: describeRule(rules[6]), r: (rules[6].r0 + rules[6].r1) / 2, ang: 0.1 },
					{ text: describeRule(rules[10]), r: (rules[10].r0 + rules[10].r1) / 2, ang: 0.6 },
				];
				const textX = lx + k + 40;
				ctx.font = font(12);
				ctx.textBaseline = 'middle';
				picks.forEach((p, i) => {
					const px = lx + Math.cos(p.ang) * p.r * k, py = cy + Math.sin(p.ang) * p.r * k;
					const ty = cy - H * 0.3 + i * H * 0.2;
					ctx.strokeStyle = c.thread;
					ctx.globalAlpha = 0.5;
					ctx.lineWidth = 0.8;
					ctx.beginPath();
					ctx.moveTo(px, py);
					ctx.lineTo(textX - 24, ty);
					ctx.lineTo(textX - 8, ty);
					ctx.stroke();
					ctx.globalAlpha = 1;
					ctx.fillStyle = c.a;
					ctx.beginPath();
					ctx.arc(px, py, 2.5, 0, Math.PI * 2);
					ctx.fill();
					ctx.fillStyle = c.thread;
					ctx.fillText(p.text, textX, ty);
				});
			}
			ctx.globalAlpha = 1;
		};
		draw();
		const ro = new ResizeObserver(draw);
		ro.observe(canvas);
		document.fonts?.ready.then(draw);
		return () => ro.disconnect();
	});
</script>

<canvas bind:this={canvas} style="aspect-ratio: {aspect}" role="img" aria-label="Concept frame: {kind}"></canvas>

<style>
	canvas { display: block; width: 100%; }
</style>
