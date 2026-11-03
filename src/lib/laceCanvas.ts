// Canvas helpers shared by the lace experiments: a resize/visibility-aware
// animation loop, and a lace renderer that accepts a point-mapping function.
import type { Lace, Pt, Strand } from './nanduti';

export const DYES = ['#d92d65', '#0f8f7e', '#e0a810', '#e46a22', '#7457c4'];

export function cssColors(el: Element) {
	const css = getComputedStyle(el);
	const v = (name: string, fallback: string) => css.getPropertyValue(name).trim() || fallback;
	return { thread: v('--thread', '#1b1b22'), a: v('--accent-a', '#d92d65'), b: v('--accent-b', '#0f8f7e') };
}

export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Runs `render` on animation frames while it returns true (busy), pauses when
 * offscreen, and re-renders on resize. Returns kick() to wake it up.
 */
export function loop(
	canvas: HTMLCanvasElement,
	render: (ctx: CanvasRenderingContext2D, size: number, now: number, dt: number) => boolean,
	aspect = 1, // width / height; `size` is the width
) {
	const ctx = canvas.getContext('2d')!;
	let size = 0, raf = 0, last = 0, visible = true;

	const paint = (now: number, dt: number) => {
		const dpr = Math.min(2, devicePixelRatio || 1);
		ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
		ctx.clearRect(0, 0, size, size / aspect);
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		return render(ctx, size, now, dt);
	};
	const frame = (now: number) => {
		raf = 0;
		const dt = last ? Math.min(0.05, (now - last) / 1000) : 1 / 60;
		last = now;
		if (paint(now, dt) && visible) raf = requestAnimationFrame(frame);
		else last = 0;
	};
	const kick = () => {
		if (!raf && visible) raf = requestAnimationFrame(frame);
	};
	const resize = () => {
		const dpr = Math.min(2, devicePixelRatio || 1);
		size = canvas.clientWidth;
		canvas.width = Math.round(size * dpr);
		canvas.height = Math.round((size / aspect) * dpr);
		paint(performance.now(), 0);
		kick();
	};
	const ro = new ResizeObserver(resize);
	ro.observe(canvas);
	const io = new IntersectionObserver(([e]) => ((visible = e.isIntersecting), kick()));
	io.observe(canvas);

	return {
		kick,
		size: () => size,
		destroy() {
			ro.disconnect();
			io.disconnect();
			cancelAnimationFrame(raf);
		},
	};
}

export type StrandStyle = { stroke: string; alpha: number; width: number } | null;

/** Draws a lace. `map` turns a unit-space point into canvas pixels. */
export function drawLace(
	ctx: CanvasRenderingContext2D,
	lace: Lace,
	map: (p: Pt) => Pt,
	style: (s: Strand) => StrandStyle,
	frac: (s: Strand) => number = () => 1,
) {
	for (const s of [...lace.warp, ...lace.rings]) {
		const f = frac(s);
		if (f <= 0) continue;
		const st = style(s);
		if (!st) continue;
		ctx.strokeStyle = st.stroke;
		ctx.globalAlpha = st.alpha;
		ctx.lineWidth = st.width;
		const n = Math.max(2, Math.ceil(s.pts.length * Math.min(1, f)));
		ctx.beginPath();
		for (let i = 0; i < n; i++) {
			const [x, y] = map(s.pts[i]);
			i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
		}
		ctx.stroke();
	}
	ctx.globalAlpha = 1;
}

/** Unit space → pixels for a square canvas, leaving a margin for scallops. */
export const toPx = (size: number, inset = 0.9) => {
	const half = size / 2, k = half * inset;
	return (p: Pt): Pt => [half + p[0] * k, half + p[1] * k];
};

export const ease = (t: number) => 1 - Math.pow(1 - Math.min(1, Math.max(0, t)), 3);

/** Default monochrome style with colored accent rings. */
export function classicStyle(c: { thread: string; a: string; b: string }) {
	const accentColor = new Map<number, string>();
	return (s: Strand): StrandStyle => {
		if (s.ring < 0) return { stroke: c.thread, alpha: 0.16, width: 0.75 };
		if (s.accent) {
			if (!accentColor.has(s.ring)) accentColor.set(s.ring, accentColor.size % 2 ? c.b : c.a);
			return { stroke: accentColor.get(s.ring)!, alpha: 0.95, width: 1.4 };
		}
		return { stroke: c.thread, alpha: 0.7, width: 1 };
	};
}

/** Weave-in timing: warp first, then ring by ring outward. */
export const weaveFrac = (t: number, rings: number) => (s: Strand) =>
	s.ring < 0 ? ease(t * 2.5) : ease(t * (rings + 2) - s.ring - 0.5);
