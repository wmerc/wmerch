<script lang="ts">
	// The hero ñandutí. Weaves itself in once, then behaves like thread: it pulls
	// toward the pointer, springs back with a little wobble, and ripples when plucked.
	import { onMount } from 'svelte';
	import { weave, type Pt, type Strand } from '../../lib/nanduti';

	let { seed = 1987, label = 'Ñandutí lace' }: { seed?: number; label?: string } = $props();

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const ctx = canvas.getContext('2d')!;
		const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const lace = weave(seed, { spokes: 72, rings: 11, accents: 2 });
		// warp threads need interior points so they can bend
		const warp: Strand[] = lace.warp.map((w) => {
			const [a, b] = w.pts;
			const pts: Pt[] = [];
			for (let i = 0; i <= 14; i++) pts.push([a[0] + ((b[0] - a[0]) * i) / 14, a[1] + ((b[1] - a[1]) * i) / 14]);
			return { ...w, pts };
		});

		const css = getComputedStyle(canvas);
		const thread = css.getPropertyValue('--thread').trim() || '#1b1b22';
		const accents = [css.getPropertyValue('--accent-a').trim() || '#e0306a', css.getPropertyValue('--accent-b').trim() || '#0f8f7e'];

		let size = 0, dpr = 1;
		const resize = () => {
			dpr = Math.min(2, devicePixelRatio || 1);
			size = canvas.clientWidth;
			canvas.width = canvas.height = Math.round(size * dpr);
			draw();
		};

		// state
		const start = performance.now();
		const WEAVE_MS = reduced ? 0 : 2600;
		let pointer: Pt = [0, 0];
		let target: Pt = [0, 0];
		let inside = false;
		const pull = { x: 0, v: 0 }; // 0..1 strength, springy
		let plucks: number[] = [];

		function offset(q: Pt, now: number): Pt {
			let x = q[0], y = q[1];
			if (pull.x > 0.001 || pull.x < -0.001) {
				const dx = q[0] - pointer[0], dy = q[1] - pointer[1];
				const g = Math.exp(-(dx * dx + dy * dy) / 0.06);
				x -= dx * 0.55 * g * pull.x;
				y -= dy * 0.55 * g * pull.x;
			}
			if (plucks.length) {
				const r = Math.hypot(q[0], q[1]) || 1e-6;
				let amp = 0;
				for (const t0 of plucks) {
					const a = (now - t0) / 1000;
					const front = a * 0.9;
					amp += 0.03 * Math.exp(-a * 1.6) * Math.exp(-((r - front) ** 2) / 0.008);
				}
				x += (q[0] / r) * amp;
				y += (q[1] / r) * amp;
			}
			return [x, y];
		}

		function stroke(s: Strand, frac: number, now: number) {
			const n = Math.max(2, Math.ceil(s.pts.length * frac));
			const half = size / 2, k = half * 0.9; // leave room for scallops and the pull
			ctx.beginPath();
			for (let i = 0; i < n; i++) {
				const [x, y] = offset(s.pts[i], now);
				const px = half + x * k, py = half + y * k;
				i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
			}
			ctx.stroke();
		}

		const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

		function draw(now = performance.now()) {
			const t = WEAVE_MS ? (now - start) / WEAVE_MS : 1;
			ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
			ctx.clearRect(0, 0, size, size);
			ctx.lineCap = 'round';
			ctx.lineJoin = 'round';

			ctx.strokeStyle = thread;
			ctx.globalAlpha = 0.16;
			ctx.lineWidth = 0.75;
			const wf = ease(t * 2.5);
			for (const w of warp) stroke(w, wf, now);

			let ai = 0;
			const accentOf = new Map<number, string>();
			for (const s of lace.rings) {
				const f = ease(t * (lace.ringCount + 2) - s.ring - 0.5);
				if (f <= 0) continue;
				if (s.accent && !accentOf.has(s.ring)) accentOf.set(s.ring, accents[ai++ % accents.length]);
				ctx.strokeStyle = s.accent ? accentOf.get(s.ring)! : thread;
				ctx.globalAlpha = s.accent ? 0.95 : 0.7;
				ctx.lineWidth = s.accent ? 1.4 : 1;
				stroke(s, f, now);
			}
			ctx.globalAlpha = 1;
			ctx.fillStyle = accents[0];
			ctx.beginPath();
			ctx.arc(size / 2, size / 2, Math.max(2, size * 0.006) * ease(t * 3), 0, Math.PI * 2);
			ctx.fill();
			return t < 1;
		}

		let raf = 0, last = 0, visible = true;
		function frame(now: number) {
			raf = 0;
			const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
			last = now;
			// smooth the pointer, and spring the pull strength (underdamped = a twang on release)
			pointer = [pointer[0] + (target[0] - pointer[0]) * 0.25, pointer[1] + (target[1] - pointer[1]) * 0.25];
			for (let s = 0; s < dt; s += 1 / 240) {
				const a = -90 * (pull.x - (inside ? 1 : 0)) - 6 * pull.v;
				pull.v += a / 240;
				pull.x += pull.v / 240;
			}
			plucks = plucks.filter((t0) => now - t0 < 2500);
			const weaving = draw(now);
			const busy = weaving || inside || Math.abs(pull.x) > 0.002 || Math.abs(pull.v) > 0.002 || plucks.length > 0;
			if (busy && visible) raf = requestAnimationFrame(frame);
			else last = 0;
		}
		const kick = () => !raf && visible && !reduced && (raf = requestAnimationFrame(frame));

		const toUnit = (e: PointerEvent): Pt => {
			const r = canvas.getBoundingClientRect();
			return [((e.clientX - r.left) / r.width) * 2 - 1, ((e.clientY - r.top) / r.height) * 2 - 1];
		};
		const onMove = (e: PointerEvent) => {
			if (e.pointerType === 'touch') return;
			target = toUnit(e);
			if (!inside) pointer = target;
			inside = Math.hypot(target[0], target[1]) < 1.05;
			kick();
		};
		const onLeave = () => ((inside = false), kick());
		const onDown = (e: PointerEvent) => {
			const p = toUnit(e);
			if (Math.hypot(p[0], p[1]) > 1) return;
			plucks.push(performance.now());
			kick();
		};

		const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), kick()));
		io.observe(canvas);
		const ro = new ResizeObserver(resize);
		ro.observe(canvas);
		resize();
		if (!reduced) {
			addEventListener('pointermove', onMove, { passive: true });
			canvas.addEventListener('pointerleave', onLeave);
			canvas.addEventListener('pointerdown', onDown);
			kick();
		}
		return () => {
			io.disconnect();
			ro.disconnect();
			removeEventListener('pointermove', onMove);
			cancelAnimationFrame(raf);
		};
	});
</script>

<canvas bind:this={canvas} role="img" aria-label={label}></canvas>

<style>
	canvas {
		display: block;
		width: 100%;
		aspect-ratio: 1;
		touch-action: manipulation;
		cursor: crosshair;
	}
</style>
