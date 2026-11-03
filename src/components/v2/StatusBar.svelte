<script lang="ts">
	// webOS status bar. Notifications rise as a banner at the bottom, then
	// collapse into a small icon up here; tap the icons to open the dashboard.
	import { onMount } from 'svelte';
	import { fly, slide } from 'svelte/transition';

	type Note = { id: string; icon: string; title: string; body: string };
	let { notes }: { notes: Note[] } = $props();

	let time = $state('');
	let banner: Note | null = $state(null);
	let parked: Note[] = $state([]);
	let dash = $state(false);

	onMount(() => {
		const fmt = () =>
			(time = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }));
		fmt();
		const clock = setInterval(fmt, 15_000);

		const queue = [...notes];
		let t: number;
		const next = () => {
			const n = queue.shift();
			if (!n) return;
			banner = n;
			t = window.setTimeout(() => {
				banner = null;
				parked = [...parked, n];
				t = window.setTimeout(next, 1400);
			}, 3800);
		};
		t = window.setTimeout(next, 2200);
		return () => (clearInterval(clock), clearTimeout(t));
	});

	function dismiss(id: string) {
		parked = parked.filter((n) => n.id !== id);
		if (!parked.length) dash = false;
	}
</script>

<div class="status">
	<span class="carrier">Will Merchan</span>
	<span class="right">
		{#if parked.length}
			<button class="icons" onclick={() => (dash = !dash)} aria-expanded={dash} aria-label="{parked.length} notifications">
				{#each parked as n (n.id)}<span in:fly={{ y: 12, duration: 300 }}>{n.icon}</span>{/each}
			</button>
		{/if}
		<span class="time">{time}</span>
		<svg width="22" height="11" viewBox="0 0 22 11" aria-hidden="true"><rect x=".5" y=".5" width="18" height="10" rx="2.5" fill="none" stroke="currentColor" opacity=".7"/><rect x="2" y="2" width="13" height="7" rx="1.2" fill="currentColor"/><rect x="19.5" y="3.5" width="1.6" height="4" rx=".8" fill="currentColor" opacity=".7"/></svg>
	</span>
</div>

{#if dash}
	<div class="dash" transition:slide={{ duration: 260 }}>
		{#each parked as n (n.id)}
			<div class="dash-item">
				<span class="ico">{n.icon}</span>
				<div><strong>{n.title}</strong><span>{n.body}</span></div>
				<button onclick={() => dismiss(n.id)} aria-label="Dismiss">×</button>
			</div>
		{/each}
	</div>
{/if}

<div class="banner-slot" aria-live="polite">
	{#if banner}
		<div class="banner" in:fly={{ y: 40, duration: 380 }} out:fly={{ y: -8, x: 120, duration: 300, opacity: 0 }}>
			<span class="ico">{banner.icon}</span>
			<div><strong>{banner.title}</strong><span>{banner.body}</span></div>
		</div>
	{/if}
</div>

<style>
	.status {
		position: fixed;
		top: 0;
		left: 0;
		right: 0;
		z-index: 500;
		height: calc(28px + env(safe-area-inset-top, 0px));
		padding: env(safe-area-inset-top, 0px) 14px 0;
		display: flex;
		align-items: center;
		justify-content: space-between;
		font-size: 12.5px;
		font-weight: 600;
		color: #f3ead8;
		background: linear-gradient(to bottom, #2b2723, #0f0d0b);
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.06) inset, 0 1px 0 #000;
	}
	.right { display: flex; align-items: center; gap: 10px; }
	.icons {
		display: flex;
		gap: 6px;
		padding: 2px 8px;
		border: 0;
		border-radius: 99px;
		font: inherit;
		color: #f2c230;
		background: rgba(255, 255, 255, 0.08);
		cursor: pointer;
	}
	.time { font-variant-numeric: tabular-nums; }

	.dash {
		position: fixed;
		top: 28px;
		right: 8px;
		z-index: 499;
		width: min(340px, calc(100vw - 16px));
		padding: 6px;
		border-radius: 0 0 16px 16px;
		background: rgba(20, 17, 14, 0.92);
		backdrop-filter: blur(16px);
		box-shadow: 0 20px 40px rgba(0, 0, 0, 0.5);
	}
	.dash-item,
	.banner {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 10px 12px;
		color: #f3ead8;
	}
	.dash-item + .dash-item { border-top: 1px solid rgba(255, 255, 255, 0.08); }
	.dash-item div,
	.banner div { display: grid; flex: 1; font-size: 13px; line-height: 1.35; }
	.dash-item span:not(.ico),
	.banner span:not(.ico) { color: rgba(243, 234, 216, 0.65); }
	.dash-item button {
		border: 0;
		background: none;
		color: rgba(243, 234, 216, 0.5);
		font-size: 20px;
		cursor: pointer;
	}
	.ico {
		width: 30px;
		height: 30px;
		display: grid;
		place-items: center;
		flex: none;
		border-radius: 8px;
		color: #1a1714;
		background: linear-gradient(to bottom, #ffe58a, #f2c230);
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.6) inset, 0 1px 2px rgba(0, 0, 0, 0.4);
	}

	.banner-slot {
		position: fixed;
		left: 50%;
		bottom: calc(96px + env(safe-area-inset-bottom, 0px));
		translate: -50% 0;
		z-index: 400;
		width: min(380px, calc(100vw - 32px));
		pointer-events: none;
	}
	.banner {
		border-radius: 14px;
		background: linear-gradient(to bottom, rgba(52, 46, 40, 0.95), rgba(24, 21, 18, 0.95));
		box-shadow: 0 1px 0 rgba(255, 255, 255, 0.1) inset, 0 16px 32px rgba(0, 0, 0, 0.5);
		backdrop-filter: blur(12px);
	}
</style>
