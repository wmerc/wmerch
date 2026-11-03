<script lang="ts">
	// Hero texture: a quiet, undyed lace. A soft circle of color follows the
	// pointer, and you can press on a thread and drag to pull it; let go and it
	// springs back. On touch screens a tap plucks the thread instead, so the
	// page still scrolls.
	import { onMount } from 'svelte';
	import { weave, seedFrom, type Pt, type Lace } from '../../lib/nanduti';
	import { loop, cssColors, drawLace, toPx, weaveFrac, DYES, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(seedFrom('Will Merchan'), { spokes: 72, rings: 11, accents: 0 });
		const rules = lace.rules!;
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		const start = performance.now();
		const INSET = 0.9, LENS_R = 0.16;
		type St = { stroke: string; alpha: number; width: number };
		const plain = (s: { ring: number }): St =>
			s.ring < 0 ? { stroke: c.thread, alpha: 0.05, width: 0.7 } : { stroke: c.thread, alpha: 0.16, width: 1 };
		const dyed = (s: { ring: number }): St =>
			s.ring < 0 ? { stroke: c.thread, alpha: 0.12, width: 0.7 } : { stroke: DYES[s.ring % DYES.length], alpha: 0.95, width: 1.6 };
		const ringOnly = (ring: number): Lace => ({ warp: [], rings: lace.rings.filter((s) => s.ring === ring), ringCount: 1 });

		// ---- cached layers (device pixels) ----
		let W = 0, builtFor = 0;
		let base: HTMLCanvasElement, dye: HTMLCanvasElement, tmp: HTMLCanvasElement;
		let liveBase: HTMLCanvasElement, liveDye: HTMLCanvasElement; // redrawn while threads move
		const blank = () => {
			const cv = document.createElement('canvas');
			cv.width = cv.height = W;
			return cv;
		};
		const paint = (cv: HTMLCanvasElement, size: number, style: (s: { ring: number }) => St, map: (p: Pt) => Pt) => {
			const x = cv.getContext('2d')!;
			x.setTransform(1, 0, 0, 1, 0, 0);
			x.clearRect(0, 0, W, W);
			x.setTransform(W / size, 0, 0, W / size, 0, 0);
			x.lineCap = x.lineJoin = 'round';
			drawLace(x, lace, map, style);
			return cv;
		};
		const build = (size: number) => {
			W = Math.round(size * Math.min(2, devicePixelRatio || 1));
			base = paint(blank(), size, plain, toPx(size, INSET));
			dye = paint(blank(), size, dyed, toPx(size, INSET));
			tmp = blank();
			liveBase = blank();
			liveDye = blank();
			builtFor = size;
		};

		// draw `src` into ctx through a soft circular window (device pixels)
		const through = (ctx: CanvasRenderingContext2D, src: HTMLCanvasElement, cx: number, cy: number, r: number) => {
			const x = tmp.getContext('2d')!;
			x.globalCompositeOperation = 'source-over';
			x.clearRect(0, 0, W, W);
			x.drawImage(src, 0, 0);
			x.globalCompositeOperation = 'destination-in';
			const g = x.createRadialGradient(cx, cy, 0, cx, cy, Math.max(1, r));
			g.addColorStop(0, '#000');
			g.addColorStop(0.5, 'rgba(0,0,0,0.85)');
			g.addColorStop(1, 'rgba(0,0,0,0)');
			x.fillStyle = g;
			x.fillRect(0, 0, W, W);
			ctx.drawImage(tmp, 0, 0);
		};

		// polar position of every lace point, so motion can travel along its thread
		const meta = new Map<Pt, { ring: number; r: number; th: number; cos: number; sin: number }>();
		for (const s of [...lace.warp, ...lace.rings])
			for (const p of s.pts) {
				const r = Math.hypot(p[0], p[1]) || 1e-6;
				meta.set(p, { ring: s.ring, r, th: Math.atan2(p[1], p[0]), cos: p[0] / r, sin: p[1] / r });
			}
		const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
		const mid = (q: (typeof rules)[number]) => (q.r0 + q.r1) / 2;
		const ringAt = (r: number) => rules.reduce((best, q) => (Math.abs(mid(q) - r) < Math.abs(mid(best) - r) ? q : best)).ring;

		// ---- interaction state (lace units: radius 1 = the lace's edge) ----
		let pointer: Pt = [0.5, 0.5], lens: Pt = [0.5, 0.5], over = false;
		const rad = { x: 0, v: 0 };
		type Touch = { ring: number; th: number; r: number; t0: number };
		const plucks: Touch[] = [];
		let held: (Touch & { from: Pt; to: Pt }) | null = null; // pull: the grabbed spot and where it's dragged to
		const releases: (Touch & { vec: Pt })[] = []; // pull: let go, springing back
		const PLUCK_LIFE = 1.8, RELEASE_LIFE = 1.6;

		// shape of a disturbance along a ring, and where it crosses the radial threads
		const alongRing = (m: { ring: number; th: number }, t: Touch, spread: number) =>
			Math.exp(-((m.ring - t.ring) ** 2) / 0.7) * Math.exp(-(wrap(m.th - t.th) ** 2) / (2 * spread * spread));
		const acrossWarp = (m: { r: number; th: number }, t: Touch) =>
			Math.exp(-(wrap(m.th - t.th) ** 2) / (2 * 0.07 * 0.07)) * Math.exp(-((m.r - t.r) ** 2) / (2 * 0.14 * 0.14));

		const l = loop(canvas, (ctx, size, now, dt) => {
			const t = reduced ? 1 : (now - start) / 2400;
			if (t < 1) {
				drawLace(ctx, lace, toPx(size, INSET), plain, weaveFrac(t, lace.ringCount));
				return true;
			}
			if (builtFor !== size) build(size);
			let busy = false;
			const age = (t0: number) => (now - t0) / 1000;
			for (const [list, life] of [[plucks, PLUCK_LIFE], [releases, RELEASE_LIFE]] as const)
				for (let i = list.length - 1; i >= 0; i--) if (age(list[i].t0) > life) list.splice(i, 1);

			// ---- displacement, in lace units ----
			let bent: ((p: Pt) => Pt) | null = null;
			if (plucks.length || releases.length || held) {
				busy = true;
				const px = toPx(size, INSET);
				const P = plucks.map((pk) => ({ pk, osc: Math.cos(Math.PI * 2 * 5.5 * age(pk.t0)) * Math.exp(-2.6 * age(pk.t0)), spread: 0.22 + 2.4 * age(pk.t0) }));
				const R = releases.map((rl) => ({ rl, osc: Math.cos(Math.PI * 2 * 4.5 * age(rl.t0)) * Math.exp(-3.2 * age(rl.t0)) }));
				const pull: Pt | null = held ? [held.to[0] - held.from[0], held.to[1] - held.from[1]] : null;
				const grabbed = held;
				bent = (p: Pt): Pt => {
					const m = meta.get(p)!;
					let x = p[0], y = p[1];
					// pluck: the ring moves in and out, the vibration spreading along it
					for (const { pk, osc, spread } of P) {
						const a = 0.0095 * Math.sqrt(0.22 / spread) * osc;
						if (m.ring >= 0) {
							const e = alongRing(m, pk, spread) * a;
							x += m.cos * e;
							y += m.sin * e;
						} else {
							const e = acrossWarp(m, pk) * a * 0.7;
							x -= m.sin * e;
							y += m.cos * e;
						}
					}
					// pull: the grabbed spot follows the pointer, the thread around it stretching after
					const drag = (vec: Pt, at: Touch, k: number) => {
						const e = (m.ring >= 0 ? alongRing(m, at, 0.42) : 0.6 * acrossWarp(m, at)) * k;
						x += vec[0] * e;
						y += vec[1] * e;
					};
					if (grabbed && pull) drag(pull, grabbed, 1);
					for (const { rl, osc } of R) drag(rl.vec, rl, osc);
					return px([x, y]);
				};
			}
			const baseImg = bent ? paint(liveBase, size, plain, bent) : base;
			const dyeImg = bent && rad.x > 0.002 ? paint(liveDye, size, dyed, bent) : dye;

			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(baseImg, 0, 0);

			// pluck / pull: the touched thread shows its color while it moves
			if (bent) {
				ctx.setTransform(W / size, 0, 0, W / size, 0, 0);
				const glowing: [number, number][] = [
					...plucks.map((pk): [number, number] => [pk.ring, 0.85 * Math.exp(-2 * age(pk.t0))]),
					...releases.map((rl): [number, number] => [rl.ring, 0.85 * Math.exp(-2.2 * age(rl.t0))]),
					...(held ? [[held.ring, 0.85] as [number, number]] : []),
				];
				for (const [ring, glow] of glowing) {
					const st = dyed({ ring });
					drawLace(ctx, ringOnly(ring), bent, () => ({ ...st, alpha: st.alpha * glow, width: 1.3 }));
				}
				ctx.setTransform(1, 0, 0, 1, 0, 0);
			}

			// the lens (hidden while pulling, so the thread itself is the focus)
			const to = over && !held ? LENS_R : 0;
			lens = [lens[0] + (pointer[0] - lens[0]) * 0.18, lens[1] + (pointer[1] - lens[1]) * 0.18];
			for (let s = 0; s < dt; s += 1 / 240) {
				rad.v += (-110 * (rad.x - to) - 16 * rad.v) / 240;
				rad.x += rad.v / 240;
			}
			if (reduced) rad.x = to;
			if (rad.x > 0.002) through(ctx, dyeImg, lens[0] * W, lens[1] * W, rad.x * W);
			if (Math.abs(pointer[0] - lens[0]) + Math.abs(pointer[1] - lens[1]) > 0.0005 || Math.abs(rad.v) > 0.001 || Math.abs(rad.x - to) > 0.001) busy = true;
			ctx.restore();
			return busy;
		});

		// ---- input: the canvas sits behind the text, so listen at the window level ----
		const toCanvas = (e: PointerEvent): Pt => {
			const r = canvas.getBoundingClientRect();
			return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
		};
		const toLace = ([u, v]: Pt): Pt => [((u - 0.5) * 2) / INSET, ((v - 0.5) * 2) / INSET];
		const onLace = ([u, v]: Pt) => Math.hypot(u - 0.5, v - 0.5) < 0.47;
		const root = document.documentElement;
		const setCursor = (cur: string) => (root.style.cursor = cur);

		const move = (e: PointerEvent) => {
			const p = toCanvas(e);
			if (held) {
				const q = toLace(p), d = [q[0] - held.from[0], q[1] - held.from[1]], len = Math.hypot(d[0], d[1]), max = 0.22;
				// thread only has so much give
				held.to = len > max ? [held.from[0] + (d[0] / len) * max, held.from[1] + (d[1] / len) * max] : q;
				l.kick();
				return;
			}
			if (e.pointerType === 'touch') return;
			const was = over;
			over = onLace(p);
			if (over && !was && rad.x < 0.01) lens = p;
			pointer = p;
			setCursor(over ? 'grab' : '');
			l.kick();
		};
		const down = (e: PointerEvent) => {
			if (reduced || (e.target as Element).closest('a, button, input, label')) return;
			const p = toCanvas(e);
			if (!onLace(p)) return;
			const q = toLace(p), r = Math.hypot(q[0], q[1]), th = Math.atan2(q[1], q[0]), now = performance.now();
			const ring = ringAt(r);
			// pull needs a held mouse or pen; a tap on a phone plucks instead so the page still scrolls
			if (e.pointerType !== 'touch') {
				const r0 = mid(rules[ring]);
				held = { ring, th, r: r0, t0: now, from: [Math.cos(th) * r0, Math.sin(th) * r0], to: q };
				e.preventDefault(); // no text selection while pulling
				setCursor('grabbing');
			} else plucks.push({ ring, th, r, t0: now });
			l.kick();
		};
		const up = () => {
			if (!held) return;
			releases.push({ ...held, t0: performance.now(), vec: [held.to[0] - held.from[0], held.to[1] - held.from[1]] });
			held = null;
			setCursor(over ? 'grab' : '');
			l.kick();
		};
		const leave = () => ((over = false), l.kick());
		addEventListener('pointermove', move, { passive: true });
		addEventListener('pointerdown', down);
		addEventListener('pointerup', up);
		addEventListener('pointercancel', up);
		root.addEventListener('pointerleave', leave);
		return () => {
			removeEventListener('pointermove', move);
			removeEventListener('pointerdown', down);
			removeEventListener('pointerup', up);
			removeEventListener('pointercancel', up);
			root.removeEventListener('pointerleave', leave);
			setCursor('');
			l.destroy();
		};
	});
</script>

<canvas bind:this={canvas} aria-hidden="true"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; }
</style>
