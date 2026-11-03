<script lang="ts">
	// webOS-style card view. Drag sideways to shuffle through, flick a card up to
	// toss it to the back of the deck, tap the front card to open it.
	import { onMount, tick } from 'svelte';
	import type { Card } from '../../data/v2';

	let { cards }: { cards: Card[] } = $props();

	type Spring = { x: number; v: number; to: number };
	const spring = (x = 0): Spring => ({ x, v: 0, to: x });

	let deckEl: HTMLDivElement;
	let cardEls: HTMLElement[] = $state([]);
	let order = $state(cards.map((_, i) => i)); // card index at each slot
	let front = $state(0); // slot index of the front card (for a11y + labels)
	let openId: string | null = $state(null);
	let overlayEl: HTMLDivElement | undefined = $state();

	const pos = spring(0); // deck scroll, in slots
	const slot = cards.map((_, i) => spring(i)); // per card, animated slot
	const lift = cards.map(() => spring(0)); // per card, vertical offset (px)
	const tilt = spring(0); // deck lean (deg) — cards lean into the shuffle like a hand of cards

	let spacing = 300;
	let reduced = false;

	function step(s: Spring, k: number, c: number, dt: number) {
		const a = -k * (s.x - s.to) - c * s.v;
		s.v += a * dt;
		s.x += s.v * dt;
	}
	const settled = (s: Spring) => Math.abs(s.x - s.to) < 0.001 && Math.abs(s.v) < 0.001;

	let raf = 0;
	let lastFrame = 0;
	function kick() {
		if (!raf) raf = requestAnimationFrame(frame);
	}
	function frame(now: number) {
		raf = 0;
		let moving = false;
		// fixed 240Hz sub-steps over real elapsed time, so 60Hz and 120Hz screens feel the same
		const elapsed = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 1 / 60;
		lastFrame = now;
		const DT = 1 / 240;
		const xDrag = dragging && axis === 'x';
		const v = xDrag ? -sampleVelocity(now).x * 1000 / spacing : pos.v;
		tilt.to = Math.max(-6, Math.min(6, -v * 2));
		for (let t = 0; t < elapsed; t += DT) {
			if (!xDrag) step(pos, 200, 27, DT);
			slot.forEach((s) => step(s, 220, 28, DT));
			lift.forEach((s, i) => (dragging && axis === 'y' && i === dragCard) || step(s, 260, 22, DT));
			step(tilt, 140, 18, DT);
		}
		if (reduced) [pos, tilt, ...slot, ...lift].forEach((s) => ((s.x = s.to), (s.v = 0)));
		render();
		moving = !settled(pos) || !settled(tilt) || slot.some((s) => !settled(s)) || lift.some((s) => !settled(s)) || dragging;
		if (moving) kick();
		else lastFrame = 0;
	}

	function render() {
		cards.forEach((_, i) => {
			const el = cardEls[i];
			if (!el) return;
			const d = slot[i].x - pos.x;
			const ad = Math.abs(d);
			const scale = 1 - Math.min(ad, 2.5) * 0.07;
			const x = d * spacing;
			const y = lift[i].x + Math.min(ad, 3) * 14;
			const rot = reduced ? 0 : tilt.x * (1 + ad * 0.3) + d * 0.5;
			el.style.transform = `translate3d(${x}px, ${y}px, 0) rotate(${rot}deg) scale(${scale})`;
			el.style.zIndex = String(100 - Math.round(ad * 10));
			el.style.setProperty('--dim', String(Math.min(ad, 1.5) * 0.28));
		});
	}

	function setFront(n: number) {
		front = Math.max(0, Math.min(cards.length - 1, n));
		pos.to = front;
		kick();
	}

	function toss(slotIndex: number) {
		const ci = order[slotIndex];
		lift[ci].to = -window.innerHeight * 1.1;
		lift[ci].v = Math.min(lift[ci].v, -1800);
		kick();
		setTimeout(() => {
			// move the card to the back of the deck, then let it settle back in
			order = [...order.slice(0, slotIndex), ...order.slice(slotIndex + 1), ci];
			order.forEach((c, s) => (slot[c].to = s));
			slot[ci].x = cards.length + 0.6;
			lift[ci].x = 40;
			lift[ci].v = 0;
			lift[ci].to = 0;
			kick();
		}, reduced ? 0 : 260);
	}

	// ---- pointer handling -------------------------------------------------
	let dragging = false;
	let axis: 'x' | 'y' | null = null;
	let dragCard = -1;
	let start = { x: 0, y: 0, t: 0, pos: 0 };
	let samples: { x: number; y: number; t: number }[] = [];

	// px/ms over the last ~80ms of movement; 0 if the pointer has paused
	function sampleVelocity(now = performance.now()) {
		const recent = samples.filter((p) => now - p.t < 80);
		if (recent.length < 2) return { x: 0, y: 0 };
		const a = recent[0], b = recent[recent.length - 1];
		const dt = Math.max(8, b.t - a.t);
		return { x: (b.x - a.x) / dt, y: (b.y - a.y) / dt };
	}

	function down(e: PointerEvent) {
		if (e.button !== 0 || openId) return;
		dragging = true;
		axis = null;
		const cardEl = (e.target as HTMLElement).closest<HTMLElement>('[data-card]');
		dragCard = cardEl ? Number(cardEl.dataset.card) : -1;
		start = { x: e.clientX, y: e.clientY, t: e.timeStamp, pos: pos.x };
		samples = [{ x: e.clientX, y: e.clientY, t: performance.now() }];
		pos.v = 0;
		deckEl.setPointerCapture(e.pointerId);
	}

	function move(e: PointerEvent) {
		if (!dragging) return;
		const dx = e.clientX - start.x;
		const dy = e.clientY - start.y;
		if (!axis && Math.hypot(dx, dy) > 6) axis = Math.abs(dx) > Math.abs(dy) || dragCard < 0 ? 'x' : 'y';
		samples.push({ x: e.clientX, y: e.clientY, t: performance.now() });
		if (samples.length > 20) samples.shift();
		if (axis === 'x') {
			let p = start.pos - dx / spacing;
			const max = cards.length - 1;
			if (p < 0) p = p * 0.35; // rubber band at the ends
			if (p > max) p = max + (p - max) * 0.35;
			pos.x = p;
		} else if (axis === 'y') {
			lift[dragCard].x = dy < 0 ? dy : dy * 0.25;
			lift[dragCard].v = 0;
		}
		kick();
	}

	function up(e: PointerEvent) {
		if (!dragging) return;
		dragging = false;
		const vel = sampleVelocity();
		if (axis === 'x') {
			// 2. the snap always lands in the direction you flicked
			const v = (-vel.x * 1000) / spacing; // slots per second
			let target: number;
			if (Math.abs(v) < 0.6) target = Math.round(pos.x);
			else {
				const extra = Math.min(2, Math.floor(Math.abs(v) / 6)); // hard flicks travel further
				target = v > 0 ? Math.floor(pos.x) + 1 + extra : Math.ceil(pos.x) - 1 - extra;
			}
			pos.v = Math.max(-12, Math.min(12, v));
			setFront(target);
		} else if (axis === 'y') {
			const s = order.indexOf(dragCard);
			if (lift[dragCard].x < -110 || vel.y < -0.7) {
				lift[dragCard].v = vel.y * 1000;
				toss(s);
			} else {
				lift[dragCard].v = vel.y * 1000;
				lift[dragCard].to = 0;
			}
		} else if (dragCard >= 0) {
			// a tap
			const s = order.indexOf(dragCard);
			if (s === front) open(dragCard);
			else setFront(s);
		}
		axis = null;
		kick();
	}

	let wheelTimer = 0;
	let wheelAcc = 0;
	let wheelLocked = false;
	function wheel(e: WheelEvent) {
		const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.shiftKey ? e.deltaY : 0;
		if (!d || openId) return;
		e.preventDefault();
		// the gesture "ends" after a short quiet gap; until then, swallow momentum events
		clearTimeout(wheelTimer);
		wheelTimer = window.setTimeout(() => {
			wheelLocked = false;
			wheelAcc = 0;
			if (pos.to !== front) setFront(front);
		}, 160);
		if (wheelLocked) return;
		wheelAcc += d;
		if (Math.abs(wheelAcc) > 40) {
			wheelLocked = true;
			pos.v = Math.sign(wheelAcc) * 4;
			setFront(front + Math.sign(wheelAcc));
		} else {
			pos.to = front + wheelAcc / spacing / 2; // a little give before it commits
			kick();
		}
	}

	function key(e: KeyboardEvent) {
		if (openId) return;
		if (e.key === 'ArrowRight') setFront(front + 1);
		else if (e.key === 'ArrowLeft') setFront(front - 1);
		else if (e.key === 'ArrowUp') toss(front);
		else if (e.key === 'Enter' || e.key === ' ') open(order[front]);
		else return;
		e.preventDefault();
	}

	// ---- open / close (card maximizes like a webOS app) -------------------
	let openRect: DOMRect | null = null;
	const clipFor = (r: DOMRect) =>
		`inset(${r.top}px ${innerWidth - r.right}px ${innerHeight - r.bottom}px ${r.left}px round 22px)`;

	async function open(ci: number) {
		openRect = cardEls[ci].getBoundingClientRect();
		openId = cards[ci].id;
		await tick();
		if (!overlayEl) return;
		overlayEl.focus();
		if (reduced) return;
		overlayEl.animate(
			[{ clipPath: clipFor(openRect), opacity: 0.6 }, { clipPath: 'inset(0px 0px 0px 0px round 0px)', opacity: 1 }],
			{ duration: 420, easing: 'cubic-bezier(.2,.9,.25,1)' },
		);
	}

	async function close() {
		if (!overlayEl) return;
		const ci = cards.findIndex((c) => c.id === openId);
		const r = cardEls[ci]?.getBoundingClientRect() ?? openRect;
		if (!reduced && r) {
			await overlayEl.animate(
				[{ clipPath: 'inset(0px 0px 0px 0px round 0px)' }, { clipPath: clipFor(r), opacity: 0.4 }],
				{ duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' },
			).finished;
		}
		openId = null;
		deckEl.focus();
	}

	function overlayKey(e: KeyboardEvent) {
		if (e.key === 'Escape') close();
	}

	let active = $derived(cards.find((c) => c.id === openId));

	onMount(() => {
		reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
		const measure = () => {
			const w = cardEls[0]?.offsetWidth ?? 340;
			spacing = w * (innerWidth < 640 ? 1.06 : 0.82);
			render();
		};
		measure();
		addEventListener('resize', measure);
		deckEl.addEventListener('wheel', wheel, { passive: false });
		return () => removeEventListener('resize', measure);
	});
</script>

<div
	class="deck"
	bind:this={deckEl}
	role="listbox"
	tabindex="0"
	aria-label="Work — use arrow keys to shuffle, Enter to open"
	aria-activedescendant="card-{cards[order[front]].id}"
	onpointerdown={down}
	onpointermove={move}
	onpointerup={up}
	onpointercancel={up}
	onkeydown={key}
>
	{#each cards as card, i (card.id)}
		<article
			class="card"
			id="card-{card.id}"
			role="option"
			aria-selected={order[front] === i}
			data-card={i}
			bind:this={cardEls[i]}
			style="--tint: {card.tint}; transform: translate3d(calc({i} * min(340px, 78vw) * var(--sp)), {Math.min(i, 3) * 14}px, 0) rotate({i * 0.5}deg) scale({1 - Math.min(i, 2.5) * 0.07})"
		>
			<header class="bar">
				<span class="app-dot"></span>
				<span>{card.app}</span>
				{#if card.locked}<span class="nda">NDA</span>{/if}
			</header>
			<div class="cover">
				{#if card.cover}
					<img src={card.cover} alt="" draggable="false" />
				{:else}
					<div class="sealed">
						<svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="4.5" y="10" width="15" height="11" rx="2.5" fill="currentColor"/></svg>
						<span>Screens available on request</span>
					</div>
				{/if}
			</div>
			<div class="body">
				<p class="meta">{card.role} · {card.dates}</p>
				<h3>{card.title}</h3>
				<p class="blurb">{card.blurb}</p>
			</div>
		</article>
	{/each}
</div>

<div class="dots" aria-hidden="true">
	{#each order as ci, s (ci)}
		<button tabindex="-1" class:on={s === front} onclick={() => setFront(s)} style="--tint: {cards[ci].tint}"></button>
	{/each}
</div>

{#if active}
	<div
		class="app"
		bind:this={overlayEl}
		role="dialog"
		aria-modal="true"
		aria-label={active.title}
		tabindex="-1"
		onkeydown={overlayKey}
		style="--tint: {active.tint}"
	>
		<header class="bar app-bar">
			<span class="app-dot"></span>
			<span>{active.app}</span>
			<button class="close" onclick={close} aria-label="Close">Done</button>
		</header>
		<div class="app-body">
			<p class="meta">{active.role} · {active.dates}</p>
			<h2>{active.title}</h2>
			<p class="lede">{active.blurb}</p>
			{#if active.points}
				<ul>
					{#each active.points as p}<li>{p}</li>{/each}
				</ul>
			{/if}
			{#if active.locked}
				<form class="vault" onsubmit={(e) => e.preventDefault()}>
					<label for="pw">The full case study is behind a password</label>
					<div class="row">
						<input id="pw" type="password" placeholder="Password from Will" />
						<button>Unlock</button>
					</div>
					<p class="hint">Recruiter or hiring manager? Email me and I'll send it over, or we can walk through it on a call.</p>
				</form>
			{:else}
				{#if active.cover}<img class="hero" src={active.cover} alt="" />{/if}
				<p class="stub">Full case study goes here.</p>
			{/if}
		</div>
	</div>
{/if}

<style>
	.deck {
		--sp: 0.82; /* card spacing as a fraction of card width; mirrored in measure() */
		position: relative;
		height: min(540px, 58svh);
		display: grid;
		place-items: center;
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;
		outline: none;
		cursor: grab;
	}
	.deck:active { cursor: grabbing; }
	@media (max-width: 639px) {
		.deck { --sp: 1.06; }
	}
	.deck:focus-visible .card[aria-selected='true'] {
		outline: 3px solid #f2c230;
		outline-offset: 4px;
	}

	.card {
		--dim: 0;
		position: absolute;
		width: min(340px, 78vw);
		height: min(480px, 52svh);
		border-radius: 22px;
		background: #f8f4ec;
		color: #22201c;
		overflow: hidden;
		display: flex;
		flex-direction: column;
		/* card stock: a bright top edge, a thin paper edge, then a soft lifted shadow */
		box-shadow:
			0 1px 0 #fff inset,
			0 0 0 1px rgba(90, 60, 30, 0.12),
			0 2px 0 #e6dccb,
			0 3px 0 rgba(90, 60, 30, 0.14),
			0 28px 50px -18px rgba(80, 50, 20, 0.45),
			0 10px 18px -10px rgba(80, 50, 20, 0.35);
		transform-origin: 50% 140%;
		will-change: transform;
	}
	.card::after {
		/* off-center cards recede, like webOS card view */
		content: '';
		position: absolute;
		inset: 0;
		background: #e9dfcd;
		opacity: var(--dim);
		pointer-events: none;
	}

	.bar {
		display: flex;
		align-items: center;
		gap: 8px;
		height: 34px;
		padding: 0 14px;
		flex: none;
		font-size: 13px;
		font-weight: 600;
		letter-spacing: 0.01em;
		color: #fff;
		text-shadow: 0 -1px 0 rgba(0, 0, 0, 0.25);
		background:
			linear-gradient(to bottom, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0) 55%),
			var(--tint);
		box-shadow: 0 -1px 0 rgba(0, 0, 0, 0.18) inset;
	}
	.app-dot {
		width: 14px;
		height: 14px;
		border-radius: 4px;
		background: radial-gradient(circle at 35% 30%, #fff, rgba(255, 255, 255, 0.4) 60%);
		box-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
	}
	.nda {
		margin-left: auto;
		font-size: 10px;
		padding: 2px 7px;
		border-radius: 99px;
		background: rgba(0, 0, 0, 0.22);
		letter-spacing: 0.08em;
	}

	.cover {
		height: 42%;
		flex: none;
		background: #e9e2d4;
		overflow: hidden;
	}
	.cover img {
		width: 100%;
		height: 100%;
		object-fit: cover;
		pointer-events: none;
	}
	.sealed {
		height: 100%;
		display: grid;
		place-content: center;
		justify-items: center;
		gap: 10px;
		color: color-mix(in srgb, var(--tint) 80%, #000);
		font-size: 13px;
		font-weight: 500;
		background:
			repeating-linear-gradient(45deg, transparent 0 10px, rgba(0, 0, 0, 0.035) 10px 11px),
			color-mix(in srgb, var(--tint) 14%, #f8f4ec);
	}

	.body { padding: 18px 20px 20px; }
	.meta {
		margin: 0;
		font-size: 12px;
		font-weight: 600;
		text-transform: uppercase;
		letter-spacing: 0.06em;
		color: color-mix(in srgb, var(--tint) 75%, #000);
	}
	h3 {
		margin: 6px 0 10px;
		font-size: 26px;
		font-weight: 300;
		line-height: 1.1;
		letter-spacing: -0.01em;
	}
	.blurb {
		margin: 0;
		display: -webkit-box;
		-webkit-line-clamp: 3;
		-webkit-box-orient: vertical;
		overflow: hidden;
		font-size: 14.5px;
		line-height: 1.5;
		color: #5b554c;
	}

	.dots {
		display: flex;
		justify-content: center;
		gap: 8px;
		margin-top: 4px;
	}
	.dots button {
		width: 7px;
		height: 7px;
		padding: 0;
		border: 0;
		border-radius: 99px;
		background: rgba(90, 60, 30, 0.2);
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.7);
		transition: width 0.3s, background 0.3s;
		cursor: pointer;
	}
	.dots button.on {
		width: 22px;
		background: var(--tint);
	}

	/* ---- maximized card ---- */
	.app {
		position: fixed;
		inset: 0;
		z-index: 1000;
		background: #f8f4ec;
		color: #22201c;
		overflow-y: auto;
		outline: none;
	}
	.app-bar {
		position: sticky;
		top: 0;
		height: 44px;
		font-size: 15px;
		z-index: 1;
	}
	.close {
		margin-left: auto;
		font: inherit;
		font-size: 13px;
		color: #fff;
		padding: 5px 14px;
		border-radius: 8px;
		border: 1px solid rgba(0, 0, 0, 0.25);
		background: linear-gradient(to bottom, rgba(255, 255, 255, 0.35), rgba(255, 255, 255, 0.05)), rgba(0, 0, 0, 0.15);
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.35) inset;
		cursor: pointer;
	}
	.app-body {
		max-width: 680px;
		margin: 0 auto;
		padding: 56px 24px 96px;
	}
	h2 {
		margin: 8px 0 18px;
		font-size: clamp(36px, 6vw, 56px);
		font-weight: 300;
		line-height: 1.05;
		letter-spacing: -0.02em;
	}
	.lede { font-size: 19px; line-height: 1.55; color: #4a453d; }
	ul { padding-left: 1.2em; line-height: 1.7; font-size: 16px; }
	.hero { width: 100%; border-radius: 14px; margin-top: 24px; }
	.stub { color: #8a8378; font-style: italic; }

	.vault {
		margin-top: 36px;
		padding: 22px;
		border-radius: 16px;
		background: linear-gradient(to bottom, #fff, #f1ebdf);
		box-shadow: 0 1px 3px rgba(0, 0, 0, 0.12), 0 0 0 1px rgba(0, 0, 0, 0.06);
	}
	.vault label { font-weight: 600; font-size: 15px; }
	.row { display: flex; gap: 8px; margin-top: 12px; }
	.vault input {
		flex: 1;
		min-width: 0;
		font: inherit;
		padding: 10px 12px;
		border-radius: 10px;
		border: 1px solid #cfc6b6;
		background: #fffdf8;
		box-shadow: 0 2px 3px rgba(0, 0, 0, 0.08) inset;
	}
	.vault button {
		font: inherit;
		font-weight: 600;
		color: #fff;
		padding: 0 18px;
		border-radius: 10px;
		border: 1px solid rgba(0, 0, 0, 0.2);
		background: linear-gradient(to bottom, rgba(255, 255, 255, 0.3), rgba(255, 255, 255, 0)), var(--tint);
		cursor: pointer;
	}
	.hint { margin: 12px 0 0; font-size: 13.5px; color: #6c665c; }
</style>
