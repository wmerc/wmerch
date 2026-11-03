<script lang="ts">
	// An annotated specimen: the lace weaves in, then leader lines draw out to
	// notes naming its rules. Point at a note to trace its ring, or the reverse.
	import { onMount } from 'svelte';
	import { weave, describeRule } from '../../lib/nanduti';
	import { loop, cssColors, classicStyle, drawLace, ease, weaveFrac, reducedMotion } from '../../lib/laceCanvas';

	const ASPECT = 1.6;
	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(1987, { spokes: 72, rings: 11, accents: 2 });
		const rules = lace.rules!;
		const c = cssColors(canvas);
		const style = classicStyle(c);
		const reduced = reducedMotion();
		const start = performance.now();
		const picks = [
			{ ring: -1, text: `${lace.spokes} threads from one center`, r: 0.03, ang: -1.0 },
			{ ring: 2, text: describeRule(rules[2]), r: 0, ang: -0.42 },
			{ ring: 6, text: describeRule(rules[6]), r: 0, ang: 0.12 },
			{ ring: 10, text: describeRule(rules[10]), r: 0, ang: 0.62 },
		].map((p) => (p.ring >= 0 ? { ...p, r: (rules[p.ring].r0 + rules[p.ring].r1) / 2 } : p));
		let hover = -2; // ring index, -1 = the threads, -2 = nothing
		let boxes: { x: number; y: number; w: number; h: number; ring: number }[] = [];
		let geo = { lx: 0, cy: 0, k: 0 };

		const l = loop(canvas, (ctx, W, now) => {
			const H = W / ASPECT, cy = H / 2, k = H * 0.43, lx = H * 0.47;
			geo = { lx, cy, k };
			const t = reduced ? 10 : (now - start) / 2400;
			const map = (p: [number, number]): [number, number] => [lx + p[0] * k, cy + p[1] * k];
			drawLace(ctx, lace, map, (s) => {
				const st = style(s)!;
				if (hover === -2) return st;
				const on = hover === -1 ? s.ring < 0 : s.ring === hover;
				return on ? { stroke: c.b, alpha: 1, width: s.ring < 0 ? 1 : 1.8 } : { ...st, alpha: st.alpha * 0.25 };
			}, weaveFrac(Math.min(1, t), lace.ringCount));

			// notes
			const textX = lx + k + 44;
			ctx.font = '500 13px "Funnel Sans Variable", sans-serif';
			ctx.textBaseline = 'middle';
			boxes = [];
			let busy = t < 1;
			picks.forEach((p, i) => {
				const f = reduced ? 1 : ease((t - 1 - i * 0.12) * 2.4);
				if (f < 1) busy = true;
				if (f <= 0) return;
				const ax = lx + Math.cos(p.ang) * p.r * k, ay = cy + Math.sin(p.ang) * p.r * k;
				const ty = cy - H * 0.3 + i * H * 0.2;
				const bx = textX - 26, ex = textX - 8;
				const on = hover === p.ring;
				ctx.strokeStyle = on ? c.b : c.thread;
				ctx.globalAlpha = on ? 1 : 0.5;
				ctx.lineWidth = on ? 1.2 : 0.8;
				// leader: anchor → elbow → note, drawn progressively
				const seg1 = Math.hypot(bx - ax, ty - ay), seg2 = ex - bx, L = (seg1 + seg2) * f;
				ctx.beginPath();
				ctx.moveTo(ax, ay);
				if (L <= seg1) ctx.lineTo(ax + ((bx - ax) * L) / seg1, ay + ((ty - ay) * L) / seg1);
				else (ctx.lineTo(bx, ty), ctx.lineTo(bx + (L - seg1), ty));
				ctx.stroke();
				ctx.globalAlpha = 1;
				ctx.fillStyle = on ? c.b : c.a;
				ctx.beginPath();
				ctx.arc(ax, ay, on ? 3.5 : 2.5, 0, Math.PI * 2);
				ctx.fill();
				const tf = Math.max(0, (f - 0.6) / 0.4);
				ctx.globalAlpha = tf;
				ctx.fillStyle = on ? c.b : c.thread;
				ctx.fillText(p.text, textX, ty);
				ctx.globalAlpha = 1;
				const w = ctx.measureText(p.text).width;
				boxes.push({ x: textX - 6, y: ty - 14, w: w + 12, h: 28, ring: p.ring });
			});
			return busy;
		}, ASPECT);

		canvas.addEventListener('pointermove', (e) => {
			const r = canvas.getBoundingClientRect();
			const x = e.clientX - r.left, y = e.clientY - r.top;
			let next = boxes.find((b) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h)?.ring ?? -2;
			if (next === -2) {
				const d = Math.hypot(x - geo.lx, y - geo.cy) / geo.k;
				const ring = rules.findIndex((rule) => d >= rule.r0 && d <= rule.r1);
				if (picks.some((p) => p.ring === ring)) next = ring;
			}
			canvas.style.cursor = next !== -2 ? 'pointer' : '';
			if (next !== hover) ((hover = next), l.kick());
		});
		canvas.addEventListener('pointerleave', () => ((hover = -2), l.kick()));
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="A ñandutí annotated with the rules that make it"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1.6; }
</style>
