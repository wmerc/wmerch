// Ñandutí ("spider web" in Guaraní) — the radial lace of Itauguá, Paraguay.
// Generates a lace as plain polylines in unit space (radius ≤ 1), so the same
// geometry can be drawn as static SVG or animated on a canvas.

export type Pt = [number, number];
export type Strand = { pts: Pt[]; ring: number; accent: boolean };
export type RingRule = { ring: number; kind: Motif; step: number; r0: number; r1: number };
export type Motif = 'zigzag' | 'scallops' | 'leaves' | 'darning' | 'net';
export type Lace = { warp: Strand[]; rings: Strand[]; ringCount: number; rules?: RingRule[]; spokes?: number };

const MOTIFS: Motif[] = ['zigzag', 'scallops', 'leaves', 'darning', 'net']; // indexed by `kind` below

export function seedFrom(text: string) {
	let h = 2166136261;
	for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
	return h >>> 0;
}

function rng(seed: number) {
	let a = seed;
	return () => {
		a = (a + 0x6d2b79f5) | 0;
		let t = Math.imul(a ^ (a >>> 15), 1 | a);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const polar = (r: number, a: number): Pt => [r * Math.cos(a), r * Math.sin(a)];

function quad(p0: Pt, c: Pt, p1: Pt, n = 8): Pt[] {
	const out: Pt[] = [];
	for (let i = 0; i <= n; i++) {
		const t = i / n, u = 1 - t;
		out.push([u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1]]);
	}
	return out;
}

export function weave(seed: number, { spokes = 48, rings = 7, accents = 2 } = {}): Lace {
	const rand = rng(seed);
	const ang = (i: number) => (i / spokes) * Math.PI * 2;
	const out: Strand[] = [];
	const rules: RingRule[] = [];
	const accentRings = new Set<number>();
	while (accentRings.size < Math.min(accents, rings)) accentRings.add(1 + Math.floor(rand() * (rings - 1)));

	let r = 0.09;
	const span = 0.9 - r;
	for (let ring = 0; ring < rings; ring++) {
		const h = (span / rings) * (0.7 + rand() * 0.25);
		const step = [1, 1, 2][Math.floor(rand() * 3)];
		const kind = ring === rings - 1 ? 1 : Math.floor(rand() * 5); // outer edge is always scalloped
		const accent = accentRings.has(ring);
		rules.push({ ring, kind: MOTIFS[kind], step, r0: r, r1: r + h });
		const push = (pts: Pt[]) => out.push({ pts, ring, accent });

		if (kind === 0) {
			// zigzag
			const pts: Pt[] = [];
			for (let i = 0; i <= spokes; i += step) pts.push(polar((i / step) % 2 ? r + h : r, ang(i)));
			push(pts);
		} else if (kind === 1) {
			// scallops: arches between spokes
			const pts: Pt[] = [];
			for (let i = 0; i < spokes; i += step * 2) {
				const seg = quad(polar(r, ang(i)), polar(r + h * 1.9, ang(i + step)), polar(r, ang(i + step * 2)));
				pts.push(...(pts.length ? seg.slice(1) : seg));
			}
			push(pts);
		} else if (kind === 2) {
			// leaves laid along the spokes
			for (let i = 0; i < spokes; i += step * 2) {
				const a = ang(i), w = (Math.PI / spokes) * step * 0.9;
				push([...quad(polar(r, a), polar(r + h / 2, a - w), polar(r + h, a)), ...quad(polar(r + h, a), polar(r + h / 2, a + w), polar(r, a)).slice(1)]);
			}
		} else if (kind === 4) {
			// net: two offset zigzags make a band of diamonds
			for (const off of [0, 1]) {
				const pts: Pt[] = [];
				for (let i = 0; i <= spokes; i += step) pts.push(polar((i / step + off) % 2 ? r + h : r, ang(i)));
				push(pts);
			}
		} else {
			// darned band: two tight circles
			for (const rr of [r + h * 0.3, r + h * 0.7]) {
				const pts: Pt[] = [];
				for (let i = 0; i <= spokes * 2; i++) pts.push(polar(rr, (i / (spokes * 2)) * Math.PI * 2));
				push(pts);
			}
		}
		r += h + span * 0.035;
	}

	const warp: Strand[] = [];
	for (let i = 0; i < spokes; i++) warp.push({ pts: [polar(0.03, ang(i)), polar(Math.min(r, 0.97), ang(i))], ring: -1, accent: false });
	return { warp, rings: out, ringCount: rings, rules, spokes };
}

export const toPath = (pts: Pt[], scale = 1) =>
	pts.map((p, i) => `${i ? 'L' : 'M'}${(p[0] * scale).toFixed(2)} ${(p[1] * scale).toFixed(2)}`).join('');

export const describeRule = (r: RingRule) =>
	`${r.kind[0].toUpperCase()}${r.kind.slice(1)}, every ${r.step === 1 ? 'thread' : r.step === 2 ? 'second thread' : `${r.step}th thread`}`;
