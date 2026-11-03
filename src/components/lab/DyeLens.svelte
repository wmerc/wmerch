<script lang="ts">
	// Undyed thread; the pointer is a soft lens that shows the dyed lace beneath.
	import { onMount } from 'svelte';
	import { weave, type Pt } from '../../lib/nanduti';
	import { loop, cssColors, drawLace, toPx, DYES, reducedMotion } from '../../lib/laceCanvas';

	let canvas: HTMLCanvasElement;

	onMount(() => {
		const lace = weave(2024, { spokes: 72, rings: 11, accents: 0 });
		const c = cssColors(canvas);
		const reduced = reducedMotion();
		let base: HTMLCanvasElement, dye: HTMLCanvasElement, tmp: HTMLCanvasElement;
		let builtFor = 0;

		const layer = (size: number, dyed: boolean) => {
			const dpr = Math.min(2, devicePixelRatio || 1);
			const cv = document.createElement('canvas');
			cv.width = cv.height = Math.round(size * dpr);
			const x = cv.getContext('2d')!;
			x.setTransform(dpr, 0, 0, dpr, 0, 0);
			x.lineCap = x.lineJoin = 'round';
			drawLace(x, lace, toPx(size), (s) =>
				s.ring < 0
					? { stroke: c.thread, alpha: dyed ? 0.3 : 0.14, width: 0.75 }
					: dyed
						? { stroke: DYES[s.ring % DYES.length], alpha: 1, width: 1.8 }
						: { stroke: c.thread, alpha: 0.5, width: 1 },
			);
			return cv;
		};

		let lens: Pt = [0.5, 0.5];
		let target: Pt = [0.5, 0.5];
		const rad = { x: 0, v: 0, to: 0 };

		const l = loop(canvas, (ctx, size, _now, dt) => {
			if (builtFor !== size) {
				base = layer(size, false);
				dye = layer(size, true);
				tmp = document.createElement('canvas');
				tmp.width = tmp.height = base.width;
				builtFor = size;
			}
			lens = [lens[0] + (target[0] - lens[0]) * 0.2, lens[1] + (target[1] - lens[1]) * 0.2];
			for (let s = 0; s < dt; s += 1 / 240) {
				rad.v += (-120 * (rad.x - rad.to) - 16 * rad.v) / 240;
				rad.x += rad.v / 240;
			}
			if (reduced) rad.x = rad.to;
			ctx.save();
			ctx.setTransform(1, 0, 0, 1, 0, 0);
			ctx.drawImage(base, 0, 0);
			if (rad.x > 0.002) {
				const t = tmp.getContext('2d')!, W = tmp.width;
				t.globalCompositeOperation = 'source-over';
				t.clearRect(0, 0, W, W);
				t.drawImage(dye, 0, 0);
				t.globalCompositeOperation = 'destination-in';
				const cx = lens[0] * W, cy = lens[1] * W, r = rad.x * W;
				const g = t.createRadialGradient(cx, cy, 0, cx, cy, r);
				g.addColorStop(0, '#000');
				g.addColorStop(0.55, '#000');
				g.addColorStop(1, 'rgba(0,0,0,0)');
				t.fillStyle = g;
				t.fillRect(0, 0, W, W);
				ctx.drawImage(tmp, 0, 0);
			}
			ctx.restore();
			const moving = Math.abs(target[0] - lens[0]) + Math.abs(target[1] - lens[1]) > 0.001;
			return moving || Math.abs(rad.x - rad.to) > 0.001 || Math.abs(rad.v) > 0.001;
		});

		const at = (e: PointerEvent) => {
			const r = canvas.getBoundingClientRect();
			target = [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
		};
		const enter = (e: PointerEvent) => {
			at(e);
			if (rad.x < 0.01) lens = target;
			rad.to = 0.26;
			l.kick();
		};
		const move = (e: PointerEvent) => (at(e), l.kick());
		const leave = () => ((rad.to = 0), l.kick());
		canvas.addEventListener('pointerenter', enter);
		canvas.addEventListener('pointerdown', enter);
		canvas.addEventListener('pointermove', move);
		canvas.addEventListener('pointerleave', leave);
		return l.destroy;
	});
</script>

<canvas bind:this={canvas} role="img" aria-label="An undyed ñandutí; your cursor shows its colors"></canvas>

<style>
	canvas { display: block; width: 100%; aspect-ratio: 1; cursor: crosshair; touch-action: pan-y; }
</style>
